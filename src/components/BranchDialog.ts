import {
	BoxRenderable,
	TextRenderable,
	type CliRenderer,
	type KeyEvent,
} from '@opentui/core'
import { COLORS } from '../config.ts'
import { checkoutBranch, getCurrentBranch } from '../services/git.ts'

export type BranchDialog = {
	isOpen: () => boolean
	open: (prBranch: string) => Promise<void>
	close: () => void
	handleKey: (key: KeyEvent) => boolean
}

export function createBranchDialog(
	renderer: CliRenderer,
	parent: BoxRenderable
): BranchDialog {
	let open = false
	let prBranch = ''
	let currentBranch: string | null = null
	let busy = false

	const backdrop = new BoxRenderable(renderer, {
		id: 'branch-backdrop',
		position: 'absolute',
		left: 0,
		top: 0,
		width: '100%',
		height: '100%',
		backgroundColor: '#00000088',
		flexDirection: 'column',
		justifyContent: 'center',
		alignItems: 'center',
		visible: false,
		zIndex: 100,
	})

	const panel = new BoxRenderable(renderer, {
		id: 'branch-panel',
		width: 56,
		flexDirection: 'column',
		border: true,
		borderStyle: 'single',
		borderColor: COLORS.borderFocus,
		backgroundColor: COLORS.panel,
		title: ' Branch ',
		titleColor: COLORS.textSelected,
		titleAlignment: 'left',
		padding: 1,
		gap: 1,
	})

	const prLine = new TextRenderable(renderer, {
		id: 'branch-pr',
		content: '',
		fg: COLORS.text,
		height: 1,
	})
	const currentLine = new TextRenderable(renderer, {
		id: 'branch-current',
		content: '',
		fg: COLORS.textDim,
		height: 1,
	})
	const hintLine = new TextRenderable(renderer, {
		id: 'branch-hint',
		content: ' Enter/c checkout · Esc close ',
		fg: COLORS.muted,
		height: 1,
	})
	const statusLine = new TextRenderable(renderer, {
		id: 'branch-status',
		content: '',
		fg: COLORS.muted,
		height: 1,
	})

	panel.add(prLine)
	panel.add(currentLine)
	panel.add(hintLine)
	panel.add(statusLine)
	backdrop.add(panel)
	parent.add(backdrop)

	function refreshLines() {
		prLine.content = ` PR-Branch:  ${prBranch || '—'}`
		currentLine.content = ` Current:    ${currentBranch ?? '— (no git repo)'}`
	}

	function setStatus(message: string, color: string = COLORS.muted) {
		statusLine.content = message ? ` ${message}` : ''
		statusLine.fg = color
	}

	async function refreshCurrentBranch() {
		currentBranch = await getCurrentBranch()
		refreshLines()
	}

	async function doCheckout() {
		if (busy) return
		if (!prBranch) {
			setStatus('No PR branch available', COLORS.voteRejected)
			return
		}
		if (currentBranch === prBranch) {
			setStatus('Already on this branch', COLORS.voteApproved)
			return
		}

		busy = true
		setStatus('Checkout…', COLORS.statusActive)
		try {
			await checkoutBranch(prBranch)
			await refreshCurrentBranch()
			setStatus(`Switched to ${prBranch}`, COLORS.voteApproved)
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err)
			setStatus(message.slice(0, 70), COLORS.voteRejected)
		} finally {
			busy = false
		}
	}

	return {
		isOpen: () => open,
		open: async (branch: string) => {
			prBranch = branch
			open = true
			busy = false
			backdrop.visible = true
			setStatus('')
			refreshLines()
			await refreshCurrentBranch()
		},
		close: () => {
			open = false
			busy = false
			backdrop.visible = false
		},
		handleKey: (key: KeyEvent) => {
			if (!open) return false

			if (key.name === 'escape' || key.name === 'esc') {
				key.preventDefault()
				open = false
				busy = false
				backdrop.visible = false
				return true
			}

			if (key.name === 'return' || key.name === 'enter' || key.sequence === '\r') {
				key.preventDefault()
				void doCheckout()
				return true
			}

			if (key.name === 'c') {
				key.preventDefault()
				void doCheckout()
				return true
			}

			// Overlay consumes all other keys (incl. q)
			key.preventDefault()
			return true
		},
	}
}
