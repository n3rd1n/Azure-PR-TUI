import {
	BoxRenderable,
	ScrollBoxRenderable,
	TabSelectRenderable,
	TextRenderable,
	type CliRenderer,
} from '@opentui/core'
import { COLORS } from '../config.ts'
import { TABS } from '../constants/tabs.ts'
import * as Pr from '../models/Pr.ts'
import * as PrList from '../models/PrList.ts'
import * as PrStatus from '../models/PrStatus.ts'
import { createPrInfoPanel } from './PrInfoPanel.ts'
import { prMetaLine, prTitleLine } from './PrRow.ts'

export type PrPanel = {
	root: BoxRenderable
	tabs: TabSelectRenderable
	setFocused: (focused: boolean) => void
	setStatus: (content: string) => void
	setPlaceholder: (message: string) => void
	showPrs: (
		repoName: string,
		status: PrStatus.Type,
		prs: PrList.Type,
		selectedIndex: number
	) => void
	restyleRow: (prs: PrList.Type, index: number, selected: boolean) => void
	ensureVisible: (prs: PrList.Type, index: number) => void
	updateInfo: (pr: Pr.Type | null) => void
}

export function createPrPanel(renderer: CliRenderer): PrPanel {
	const tabs = new TabSelectRenderable(renderer, {
		id: 'pr-tabs',
		width: '100%',
		options: TABS,
		tabWidth: 14,
		showDescription: false,
		showUnderline: true,
		wrapSelection: false,
		backgroundColor: COLORS.panel,
		textColor: COLORS.textDim,
		focusedBackgroundColor: COLORS.panel,
		focusedTextColor: COLORS.textSelected,
		selectedBackgroundColor: COLORS.panel,
		selectedTextColor: COLORS.textSelected,
		keyBindings: [
			{ name: 'h', action: 'move-left' },
			{ name: 'l', action: 'move-right' },
			{ name: 'left', action: 'move-left' },
			{ name: 'right', action: 'move-right' },
		],
	})

	const statusText = new TextRenderable(renderer, {
		id: 'pr-status',
		content: '',
		fg: COLORS.muted,
		height: 1,
	})

	const list = new ScrollBoxRenderable(renderer, {
		id: 'pr-list',
		flexGrow: 1,
		scrollX: false,
		scrollY: true,
		stickyScroll: false,
		viewportCulling: false,
		rootOptions: {
			border: false,
			flexGrow: 1,
		},
		contentOptions: {
			flexDirection: 'column',
			backgroundColor: COLORS.panel,
		},
	})

	const infoPanel = createPrInfoPanel(renderer)

	const contentRow = new BoxRenderable(renderer, {
		id: 'pr-content-row',
		flexDirection: 'row',
		flexGrow: 1,
		gap: 1,
	})
	contentRow.add(list)
	contentRow.add(infoPanel.root)

	const root = new BoxRenderable(renderer, {
		id: 'pr-panel',
		flexGrow: 1,
		flexDirection: 'row',
		border: true,
		borderStyle: 'single',
		borderColor: COLORS.border,
		backgroundColor: COLORS.panel,
		title: ' Pull Requests ',
		titleColor: COLORS.muted,
		titleAlignment: 'left',
		padding: 1,
		gap: 1,
	})

	const tabsAndContentRoot = new BoxRenderable(renderer, {
		id: 'tabs-and-content-root',
		flexGrow: 1,
		flexDirection: 'column',
		gap: 1,
	})

	tabsAndContentRoot.add(tabs)
	tabsAndContentRoot.add(contentRow)
	tabsAndContentRoot.add(statusText)
	root.add(tabsAndContentRoot)
	root.add(infoPanel.root)

	function clear() {
		const children = [...list.getChildren()]
		for (const child of children) {
			list.remove(child.id)
		}
	}

	function setStatus(content: string) {
		statusText.content = content
	}

	function setPlaceholder(message: string) {
		clear()
		list.add(
			new TextRenderable(renderer, {
				id: 'pr-placeholder',
				content: message,
				fg: COLORS.muted,
				height: 1,
			})
		)
	}

	function ensureVisible(prs: PrList.Type, index: number) {
		const pr = prs[index]
		if (!pr) return
		const rowHeight = 2
		const viewH = list.viewport.height
		if (viewH <= 0) {
			setTimeout(() => {
				list.scrollChildIntoView(`pr-row-${pr.id}`)
			}, 0)
			return
		}
		const top = index * rowHeight
		const bottom = top + rowHeight
		const scrollTop = list.scrollTop
		if (top < scrollTop) {
			list.scrollTop = top
		} else if (bottom > scrollTop + viewH) {
			list.scrollTop = bottom - viewH
		}
	}

	function createRow(pr: Pr.Type, selected: boolean) {
		const rowId = `pr-row-${pr.id}`
		const row = new BoxRenderable(renderer, {
			id: rowId,
			flexDirection: 'column',
			height: 2,
			minHeight: 2,
			flexShrink: 0,
			backgroundColor: COLORS.panel,
		})
		row.add(
			new TextRenderable(renderer, {
				id: `${rowId}-title`,
				content: prTitleLine(pr, selected),
				height: 1,
			})
		)
		row.add(
			new TextRenderable(renderer, {
				id: `${rowId}-meta`,
				content: prMetaLine(pr, selected),
				height: 1,
			})
		)
		return row
	}

	function render(prs: PrList.Type, selectedIndex: number) {
		clear()
		if (prs.length === 0) {
			setPlaceholder('No PRs in this tab')
			return
		}
		for (let i = 0; i < prs.length; i++) {
			list.add(createRow(prs[i]!, i === selectedIndex))
		}
		ensureVisible(prs, selectedIndex)
	}

	function showPrs(
		repoName: string,
		status: PrStatus.Type,
		prs: PrList.Type,
		selectedIndex: number
	) {
		if (prs.length === 0) {
			setPlaceholder('No PRs in this tab')
			setStatus(` ${repoName} · ${status} · 0 `)
			return
		}
		render(prs, selectedIndex)
		const approvedCount = prs.filter((p) => p.approved).length
		setStatus(
			` ${repoName} · ${status} · ${prs.length} (approved: ${approvedCount}) `
		)
	}

	function restyleRow(prs: PrList.Type, index: number, selected: boolean) {
		const pr = prs[index]
		if (!pr) return
		const rowId = `pr-row-${pr.id}`
		const row = list.getChildren().find((c) => c.id === rowId)
		if (!row) return
		const parts = row.getChildren()
		const title = parts.find((c) => c.id === `${rowId}-title`)
		const meta = parts.find((c) => c.id === `${rowId}-meta`)
		if (title && 'content' in title) {
			;(title as TextRenderable).content = prTitleLine(pr, selected)
		}
		if (meta && 'content' in meta) {
			;(meta as TextRenderable).content = prMetaLine(pr, selected)
		}
	}

	function setFocused(focused: boolean) {
		root.borderColor = focused ? COLORS.borderFocus : COLORS.border
		root.titleColor = focused ? COLORS.textSelected : COLORS.muted
	}

	function updateInfo(pr: Pr.Type | null) {
		infoPanel.update(pr)
	}

	return {
		root,
		tabs,
		setFocused,
		setStatus,
		setPlaceholder,
		showPrs,
		restyleRow,
		ensureVisible,
		updateInfo,
	}
}
