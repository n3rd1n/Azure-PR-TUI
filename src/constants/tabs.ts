import * as PrStatus from '../models/PrStatus.ts'

export const TABS: { name: string; description: string; value: PrStatus.Type }[] = [
	{ name: 'active', description: 'Open PRs', value: 'active' },
	{ name: 'completed', description: 'Completed PRs', value: 'completed' },
	{ name: 'abandoned', description: 'Abandoned PRs', value: 'abandoned' },
]
