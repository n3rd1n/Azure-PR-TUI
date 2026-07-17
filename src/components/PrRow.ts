import { fg, t } from '@opentui/core'
import { COLORS, ICONS } from '../config.ts'
import * as Pr from '../models/Pr.ts'

export function prTitleLine(pr: Pr.Type, selected: boolean) {
	const draft = pr.isDraft ? '[draft] ' : ''
	const marker = selected ? '>' : ' '
	const markerColor = selected ? COLORS.textSelected : COLORS.textDim
	const titleColor = selected ? COLORS.titleSelected : COLORS.title

	return t`${fg(markerColor)(`${marker} `)}${fg(COLORS.draft)(draft)}${fg(titleColor)(pr.title)}`
}

export function prMetaLine(pr: Pr.Type, selected: boolean) {
	const dateColor = selected ? COLORS.dateSelected : COLORS.date
	const authorColor = selected ? COLORS.authorSelected : COLORS.author

	const conflict = pr.mergeStatus === 'succeeded' ? ICONS.conflictOk : ICONS.conflictBad
	const reviewer = pr.approved ? ICONS.reviewerOk : ICONS.reviewerBad
	const checks = pr.checksAllPassed === true ? ICONS.checksOk : ICONS.checksBad

	return t`  ${conflict} ${reviewer} ${checks} ${fg(COLORS.separator)('|')} ${fg(dateColor)(pr.createdAt)} ${fg(COLORS.separator)('|')} ${fg(authorColor)(pr.createdBy)}`
}
