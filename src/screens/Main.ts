import {
	BoxRenderable,
	TabSelectRenderableEvents,
	type CliRenderer,
	type KeyEvent,
} from '@opentui/core'
import { createBranchDialog } from '../components/BranchDialog.ts'
import { createHelpBar } from '../components/HelpBar.ts'
import { createPrPanel } from '../components/PrPanel.ts'
import { createRepoPanel } from '../components/RepoPanel.ts'
import { COLORS } from '../config.ts'
import * as FocusPane from '../models/FocusPane.ts'
import * as Pr from '../models/Pr.ts'
import * as PrList from '../models/PrList.ts'
import * as PrStatus from '../models/PrStatus.ts'
import * as Repo from '../models/Repo.ts'
import * as RepoList from '../models/RepoList.ts'
import { listPullRequests, listRepos, openUrl, prWebUrl } from '../services/azure.ts'
import {
	loadState,
	saveState,
	sortReposByPin,
	togglePin,
	type AppState,
} from '../state.ts'

export async function mountMain(renderer: CliRenderer): Promise<void> {
	let focus: FocusPane.Type = FocusPane.create()
	let repos: RepoList.Type = RepoList.create()
	let repoIndex = 0
	let appState: AppState = { pinnedRepoIds: [] }
	let loadToken = 0
	let currentStatus: PrStatus.Type = 'active'
	let currentPrs: PrList.Type = PrList.create()
	let prIndex = 0
	const activePrCache = new Map<string, PrList.Type>()

	const repoPanel = createRepoPanel(renderer)
	const prPanel = createPrPanel(renderer)
	const helpBar = createHelpBar(renderer)

	const mainRow = new BoxRenderable(renderer, {
		id: 'main-row',
		flexDirection: 'row',
		flexGrow: 1,
		gap: 1,
	})
	mainRow.add(repoPanel.root)
	mainRow.add(prPanel.root)

	const root = new BoxRenderable(renderer, {
		id: 'root',
		flexDirection: 'column',
		width: '100%',
		height: '100%',
		padding: 1,
		gap: 1,
		backgroundColor: COLORS.bg,
	})
	root.add(mainRow)
	root.add(helpBar.renderable)
	renderer.root.add(root)

	const branchDialog = createBranchDialog(renderer, root)

	function selectedRepo(): Repo.Type | null {
		return repos[repoIndex] ?? null
	}

	function applyFocus() {
		repoPanel.setFocused(focus === 'repos')
		prPanel.setFocused(focus === 'prs')
		helpBar.update(focus)
	}

	function setFocus(pane: FocusPane.Type) {
		focus = pane
		applyFocus()
	}

	async function openBranchDialog() {
		const pr = currentPrs[prIndex]
		if (!pr) return
		await branchDialog.open(pr.sourceBranch)
	}

	function refreshRepoList(keepSelectedId?: string | null) {
		const selectedId = keepSelectedId ?? selectedRepo()?.id ?? null
		repos = sortReposByPin(repos, appState.pinnedRepoIds)
		if (selectedId) {
			const idx = repos.findIndex((r) => r.id === selectedId)
			repoIndex = idx >= 0 ? idx : 0
		} else {
			repoIndex = 0
		}
		repoPanel.render(repos, repoIndex, appState.pinnedRepoIds)
	}

	function moveRepo(delta: number) {
		if (repos.length === 0) return
		const prev = repoIndex
		const next = Math.max(0, Math.min(repos.length - 1, repoIndex + delta))
		if (prev === next) return
		repoIndex = next
		repoPanel.restyleRow(repos, prev, false, appState.pinnedRepoIds)
		repoPanel.restyleRow(repos, next, true, appState.pinnedRepoIds)
		repoPanel.ensureVisible(repos, next)
		void loadPrs()
	}

	async function toggleSelectedPin() {
		const repo = selectedRepo()
		if (!repo) return
		appState = togglePin(appState, repo.id)
		refreshRepoList(repo.id)
		try {
			await saveState(appState)
		} catch {
			// Pin stays visible in session; saving may silently fail
		}
	}

	function movePr(delta: number) {
		if (currentPrs.length === 0) return
		const prev = prIndex
		const next = Math.max(0, Math.min(currentPrs.length - 1, prIndex + delta))
		if (prev === next) return
		prIndex = next
		prPanel.restyleRow(currentPrs, prev, false)
		prPanel.restyleRow(currentPrs, next, true)
		prPanel.ensureVisible(currentPrs, next)
		prPanel.updateInfo(currentPrs[prIndex] ?? null)
	}

	async function openSelectedPr(view?: 'files') {
		const repo = selectedRepo()
		const pr = currentPrs[prIndex]
		if (!repo || !pr) return
		try {
			await openUrl(prWebUrl(repo.name, pr.id, view))
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err)
			prPanel.setStatus(` Failed to open: ${message.slice(0, 60)} `)
		}
	}

	function showPrs(repoName: string, status: PrStatus.Type, prs: PrList.Type) {
		currentPrs = prs
		prIndex = 0
		prPanel.showPrs(repoName, status, prs, prIndex)
		prPanel.updateInfo(prs[0] ?? null)
	}

	async function loadPrs(options?: { force?: boolean }) {
		const repo = selectedRepo()
		const token = ++loadToken
		const status = currentStatus
		const force = options?.force ?? false

		if (!repo) {
			currentPrs = []
			prIndex = 0
			prPanel.setPlaceholder('No repository')
			prPanel.setStatus(' PRs ')
			prPanel.updateInfo(null)
			return
		}

		if (status === 'active' && !force) {
			const cached = activePrCache.get(repo.id)
			if (cached) {
				showPrs(repo.name, status, cached)
				return
			}
		}

		prPanel.setStatus(` ${repo.name} · ${status} · loading… `)
		currentPrs = []
		prIndex = 0
		prPanel.setPlaceholder('Loading…')
		prPanel.updateInfo(null)

		try {
			const prs = await listPullRequests(repo.name, status)
			if (token !== loadToken) return

			if (status === 'active') {
				activePrCache.set(repo.id, prs)
			}

			showPrs(repo.name, status, prs)
		} catch (err) {
			if (token !== loadToken) return
			const message = err instanceof Error ? err.message : String(err)
			currentPrs = []
			prIndex = 0
			prPanel.setPlaceholder(`Error: ${message.slice(0, 80)}`)
			prPanel.setStatus(` ${repo.name} · ${status} · error `)
		}
	}

	async function loadRepos() {
		const keepSelectedId = selectedRepo()?.id ?? null
		activePrCache.clear()
		repoPanel.setMessage(' Loading… ')
		prPanel.setStatus(' Loading repositories… ')
		currentPrs = []
		prIndex = 0
		prPanel.setPlaceholder('Loading…')

		try {
			const loaded = await listRepos()
			repos = sortReposByPin(loaded, appState.pinnedRepoIds)
			if (repos.length === 0) {
				repoIndex = 0
				repoPanel.render(repos, repoIndex, appState.pinnedRepoIds)
				prPanel.setPlaceholder('—')
				prPanel.setStatus(' No repositories ')
				return
			}
			refreshRepoList(keepSelectedId)
			await loadPrs({ force: true })
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err)
			repos = []
			repoIndex = 0
			repoPanel.setMessage(` Error: ${message.slice(0, 40)} `)
			prPanel.setStatus(' Azure DevOps error ')
			currentPrs = []
			prIndex = 0
			prPanel.setPlaceholder('Could not load repos — check az login')
		}
	}

	function reload() {
		if (focus === 'repos') {
			void loadRepos()
		} else {
			void loadPrs({ force: true })
		}
	}

	prPanel.tabs.on(TabSelectRenderableEvents.SELECTION_CHANGED, (_index, option) => {
		currentStatus = (option?.value as PrStatus.Type) ?? 'active'
		void loadPrs()
	})

	renderer.keyInput.on('keypress', (key: KeyEvent) => {
		if (branchDialog.handleKey(key)) return

		if (key.name === 'q') {
			key.preventDefault()
			renderer.destroy()
			process.exit(0)
		}

		if (key.name === 'tab') {
			key.preventDefault()
			setFocus(focus === 'repos' ? 'prs' : 'repos')
			return
		}

		if (key.name === 'r') {
			key.preventDefault()
			reload()
			return
		}

		if (focus === 'repos') {
			if (key.name === 'return' || key.name === 'enter' || key.sequence === '\r') {
				key.preventDefault()
				setFocus('prs')
				return
			}
			if (key.name === 'l' || key.name === 'right') {
				key.preventDefault()
				setFocus('prs')
				return
			}
			if (key.name === 'p') {
				key.preventDefault()
				void toggleSelectedPin()
				return
			}
			if (key.name === 'j' || key.name === 'down') {
				key.preventDefault()
				moveRepo(1)
				return
			}
			if (key.name === 'k' || key.name === 'up') {
				key.preventDefault()
				moveRepo(-1)
				return
			}
		}

		if (focus === 'prs') {
			if (key.name === 'escape' || key.name === 'esc') {
				key.preventDefault()
				setFocus('repos')
				return
			}
			if (key.name === 'return' || key.name === 'enter' || key.sequence === '\r') {
				key.preventDefault()
				void openBranchDialog()
				return
			}
			if (key.name === 'h' || key.name === 'left') {
				key.preventDefault()
				if (prPanel.tabs.getSelectedIndex() === 0) {
					setFocus('repos')
				} else {
					prPanel.tabs.moveLeft()
				}
				return
			}
			if (key.name === 'l' || key.name === 'right') {
				key.preventDefault()
				prPanel.tabs.moveRight()
				return
			}
			if (key.name === 'j' || key.name === 'down') {
				key.preventDefault()
				movePr(1)
				return
			}
			if (key.name === 'k' || key.name === 'up') {
				key.preventDefault()
				movePr(-1)
				return
			}
			if (key.name === 'o') {
				key.preventDefault()
				void openSelectedPr()
				return
			}
			if (key.name === 'f') {
				key.preventDefault()
				void openSelectedPr('files')
				return
			}
		}
	})

	appState = await loadState()
	await loadRepos()
	applyFocus()
}
