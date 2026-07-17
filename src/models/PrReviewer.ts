import * as ReviewerVote from './ReviewerVote.ts'

export type Type = {
	name: string
	vote: ReviewerVote.Type
	isRequired: boolean
}

export function create(): Type {
	return {
		name: '',
		vote: ReviewerVote.create(),
		isRequired: true,
	}
}
