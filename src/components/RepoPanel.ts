import {
	BoxRenderable,
	ScrollBoxRenderable,
	TextRenderable,
	fg,
	t,
	type CliRenderer,
} from '@opentui/core'
import { COLORS, ICONS } from '../config.ts'
import * as Repo from '../models/Repo.ts'
import * as RepoList from '../models/RepoList.ts'

function rowContent(repo: Repo.Type, selected: boolean, pinned: boolean) {
	const textColor = selected ? COLORS.textSelected : COLORS.textDim
	const marker = selected ? '>' : ' '
	return pinned
		? t`${fg(textColor)(`${marker} `)}${fg(COLORS.pin)(`${ICONS.pin} `)}${fg(textColor)(repo.name)}`
		: t`${fg(textColor)(`${marker}  ${repo.name}`)}`
}

export type RepoPanel = {
	root: BoxRenderable
	setFocused: (focused: boolean) => void
	clear: () => void
	setMessage: (message: string) => void
	render: (repos: RepoList.Type, selectedIndex: number, pinnedIds: string[]) => void
	restyleRow: (
		repos: RepoList.Type,
		index: number,
		selected: boolean,
		pinnedIds: string[]
	) => void
	ensureVisible: (repos: RepoList.Type, index: number) => void
}

export function createRepoPanel(renderer: CliRenderer): RepoPanel {
	const list = new ScrollBoxRenderable(renderer, {
		id: 'repo-list',
		flexGrow: 1,
		scrollX: false,
		scrollY: true,
		stickyScroll: false,
		viewportCulling: false,
		rootOptions: { backgroundColor: COLORS.panel, flexDirection: 'column' },
		contentOptions: { flexDirection: 'column', backgroundColor: COLORS.panel },
	})

	const root = new BoxRenderable(renderer, {
		id: 'repo-panel',
		width: 28,
		flexDirection: 'column',
		border: true,
		borderStyle: 'single',
		borderColor: COLORS.borderFocus,
		backgroundColor: COLORS.panel,
		title: ' Repositories ',
		titleColor: COLORS.muted,
		titleAlignment: 'left',
		padding: 1,
	})
	root.add(list)

	function clear() {
		const children = [...list.getChildren()]
		for (const child of children) {
			list.remove(child.id)
		}
	}

	function setMessage(message: string) {
		clear()
		list.add(
			new TextRenderable(renderer, {
				id: 'repo-message',
				content: message,
				fg: COLORS.muted,
				height: 1,
			})
		)
	}

	function ensureVisible(repos: RepoList.Type, index: number) {
		const repo = repos[index]
		if (!repo) return
		const viewH = list.viewport.height
		if (viewH <= 0) {
			setTimeout(() => {
				list.scrollChildIntoView(`repo-row-${repo.id}`)
			}, 0)
			return
		}
		const top = index
		const bottom = top + 1
		const scrollTop = list.scrollTop
		if (top < scrollTop) {
			list.scrollTop = top
		} else if (bottom > scrollTop + viewH) {
			list.scrollTop = bottom - viewH
		}
	}

	function render(repos: RepoList.Type, selectedIndex: number, pinnedIds: string[]) {
		clear()
		if (repos.length === 0) {
			setMessage(' No repos ')
			return
		}

		const pinned = new Set(pinnedIds)
		for (let i = 0; i < repos.length; i++) {
			const repo = repos[i]!
			list.add(
				new TextRenderable(renderer, {
					id: `repo-row-${repo.id}`,
					content: rowContent(repo, i === selectedIndex, pinned.has(repo.id)),
					height: 1,
					minHeight: 1,
					flexShrink: 0,
				})
			)
		}
		list.scrollTop = 0
		ensureVisible(repos, selectedIndex)
	}

	function restyleRow(
		repos: RepoList.Type,
		index: number,
		selected: boolean,
		pinnedIds: string[]
	) {
		const repo = repos[index]
		if (!repo) return
		const row = list.getChildren().find((c) => c.id === `repo-row-${repo.id}`)
		if (!row || !('content' in row)) return
		;(row as TextRenderable).content = rowContent(
			repo,
			selected,
			pinnedIds.includes(repo.id)
		)
	}

	function setFocused(focused: boolean) {
		root.borderColor = focused ? COLORS.borderFocus : COLORS.border
		root.titleColor = focused ? COLORS.textSelected : COLORS.muted
	}

	return {
		root,
		setFocused,
		clear,
		setMessage,
		render,
		restyleRow,
		ensureVisible,
	}
}
