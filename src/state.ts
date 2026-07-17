import { homedir } from 'os'
import { join } from 'path'
import { mkdir } from 'fs/promises'

export interface AppState {
	pinnedRepoIds: string[]
}

const STATE_DIR = join(homedir(), '.config', 'az-pr')
export const STATE_PATH = join(STATE_DIR, 'state.json')

export async function loadState(): Promise<AppState> {
	try {
		const file = Bun.file(STATE_PATH)
		if (!(await file.exists())) return { pinnedRepoIds: [] }
		const data = (await file.json()) as Partial<AppState>
		return {
			pinnedRepoIds: Array.isArray(data.pinnedRepoIds)
				? data.pinnedRepoIds.filter(
						(id): id is string => typeof id === 'string'
					)
				: [],
		}
	} catch {
		return { pinnedRepoIds: [] }
	}
}

export async function saveState(state: AppState): Promise<void> {
	await mkdir(STATE_DIR, { recursive: true })
	await Bun.write(STATE_PATH, `${JSON.stringify(state, null, 2)}\n`)
}

export function isPinned(state: AppState, repoId: string): boolean {
	return state.pinnedRepoIds.includes(repoId)
}

export function togglePin(state: AppState, repoId: string): AppState {
	const pinned = new Set(state.pinnedRepoIds)
	if (pinned.has(repoId)) pinned.delete(repoId)
	else pinned.add(repoId)
	return { pinnedRepoIds: [...pinned] }
}

export function sortReposByPin<T extends { id: string; name: string }>(
	repos: T[],
	pinnedIds: string[]
): T[] {
	const pinned = new Set(pinnedIds)
	const byName = (a: T, b: T) => a.name.localeCompare(b.name)
	return [
		...repos.filter((r) => pinned.has(r.id)).sort(byName),
		...repos.filter((r) => !pinned.has(r.id)).sort(byName),
	]
}
