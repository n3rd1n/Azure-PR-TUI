import { COLORS } from '../config.ts'

export type Type = 'approved' | 'pending' | 'rejected'

export function create(): Type {
	return 'pending'
}

export function voteColor(vote: Type): string {
	switch (vote) {
		case 'approved':
			return COLORS.voteApproved
		case 'rejected':
			return COLORS.voteRejected
		default:
			return COLORS.votePending
	}
}
