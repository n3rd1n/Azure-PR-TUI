import * as PrReviewerList from './PrReviewerList.ts'
import * as PrStatus from './PrStatus.ts'

export type Type = {
	id: number
	title: string
	createdBy: string
	createdAt: string
	isDraft: boolean
	approved: boolean
	reviewers: PrReviewerList.Type
	status: PrStatus.Type
	mergeStatus: string
	checksAllPassed: boolean | null
	sourceBranch: string
	targetBranch: string
}

export function create(): Type {
	return {
		id: 0,
		title: '',
		createdBy: '',
		createdAt: '',
		isDraft: false,
		approved: false,
		reviewers: PrReviewerList.create(),
		status: PrStatus.create(),
		mergeStatus: 'notSet',
		checksAllPassed: null,
		sourceBranch: '',
		targetBranch: '',
	}
}

export function isMergeReady(pr: Type): boolean | null {
	const noConflicts = pr.mergeStatus === 'succeeded'
	const requiredReviewers = pr.reviewers.filter((r) => r.isRequired)
	const hasApproval = requiredReviewers.length > 0
		? requiredReviewers.some((r) => r.vote === 'approved')
		: pr.reviewers.some((r) => r.vote === 'approved')
	if (pr.checksAllPassed === null) return null
	return noConflicts && hasApproval && pr.checksAllPassed
}
