import { BoxRenderable, TextRenderable, fg, t, type CliRenderer } from '@opentui/core'
import { COLORS, ICONS } from '../config.ts'
import * as Pr from '../models/Pr.ts'
import * as PrStatus from '../models/PrStatus.ts'
import * as ReviewerVote from '../models/ReviewerVote.ts'
export type PrInfoPanel = {
	root: BoxRenderable
	update: (pr: Pr.Type | null) => void
	clear: () => void
}

export function createPrInfoPanel(renderer: CliRenderer): PrInfoPanel {
	const root = new BoxRenderable(renderer, {
		id: 'pr-info-panel',
		width: 36,
		flexDirection: 'column',
		border: true,
		borderStyle: 'single',
		borderColor: COLORS.border,
		backgroundColor: COLORS.panel,
		title: ' Information ',
		titleColor: COLORS.muted,
		titleAlignment: 'left',
		padding: 1,
		gap: 0,
	})

	const lines: TextRenderable[] = []
	const MAX_LINES = 24

	for (let i = 0; i < MAX_LINES; i++) {
		const line = new TextRenderable(renderer, {
			id: `pr-info-line-${i}`,
			content: '',
			fg: COLORS.muted,
			height: 1,
		})
		lines.push(line)
		root.add(line)
	}

	function setLine(index: number, content: string | ReturnType<typeof t>, color?: string) {
		if (index >= MAX_LINES) return
		const line = lines[index]!
		line.content = content
		if (color) line.fg = color
	}

	function clearLines() {
		for (const line of lines) {
			line.content = ''
		}
	}

	function check(ok: boolean, label: string) {
		const icon = ok ? ICONS.checkPass : ICONS.checkFail
		const color = ok ? COLORS.voteApproved : COLORS.voteRejected
		return t`  ${fg(color)(icon)} ${fg(COLORS.textDim)(label)}`
	}

	function update(pr: Pr.Type | null) {
		clearLines()
		if (!pr) return

		let row = 0

		setLine(row++, t`${fg(COLORS.muted)('PR')} ${fg(COLORS.prIdSelected)(`#${pr.id}`)}`, COLORS.muted)
		row++
		setLine(row++, t`${fg(COLORS.muted)('Branches')}`, COLORS.muted)
		setLine(row++, t`  ${fg(COLORS.textSelected)(pr.sourceBranch || '—')}`)
		setLine(row++, t`  ${fg(COLORS.textDim)('to:')} ${fg(COLORS.textSelected)(pr.targetBranch || '—')}`)
		row++
		setLine(row++, t`${fg(COLORS.muted)('Status')}`, COLORS.muted)
		const statusColor = PrStatus.statusIconColor(pr.status)
		const draft = pr.isDraft ? ' (draft)' : ''
		setLine(row++, t`  ${fg(statusColor)(`${pr.status}${draft}`)}`)
		row++

		setLine(row++, t`${fg(COLORS.muted)('Merge Readiness')}`, COLORS.muted)

		const noConflicts = pr.mergeStatus === 'succeeded'
		setLine(row++, check(noConflicts, 'No conflicts'))

		const requiredReviewers = pr.reviewers.filter((r) => r.isRequired)
		const hasRequiredApproval = requiredReviewers.length > 0
			? requiredReviewers.some((r) => r.vote === 'approved')
			: pr.reviewers.some((r) => r.vote === 'approved')
		setLine(row++, check(hasRequiredApproval, 'Reviewer approved'))

		setLine(row++, check(pr.checksAllPassed === true, 'Checks passed'))
		row++

		setLine(row++, t`${fg(COLORS.muted)('Created')}`, COLORS.muted)
		setLine(row++, t`  ${fg(COLORS.textDim)(pr.createdAt)}`)
		setLine(row++, t`  ${fg(COLORS.authorSelected)(pr.createdBy)}`)
		row++

		if (pr.reviewers.length > 0) {
			setLine(row++, t`${fg(COLORS.muted)('Reviewer')}`, COLORS.muted)
			for (const reviewer of pr.reviewers) {
				if (row >= MAX_LINES) break
				const voteIcon = ReviewerVote.voteColor(reviewer.vote)
				const optionalTag = reviewer.isRequired ? '' : ' (optional)'
				setLine(row++, t`  ${fg(voteIcon)(ICONS.reviewerDot)} ${fg(COLORS.textDim)(reviewer.name)}${fg(COLORS.muted)(optionalTag)}`)
			}
		}
	}

	return { root, update, clear: clearLines }
}
