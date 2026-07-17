import { $ } from 'bun'

export async function getCurrentBranch(): Promise<string | null> {
	const inside = await $`git rev-parse --is-inside-work-tree`.quiet()
	if (inside.exitCode !== 0) return null

	const result = await $`git branch --show-current`.quiet()
	if (result.exitCode !== 0) return null
	const branch = result.stdout.toString().trim()
	return branch || null
}

export async function checkoutBranch(branch: string): Promise<void> {
	if (!branch) throw new Error('No branch specified')

	const inside = await $`git rev-parse --is-inside-work-tree`.quiet()
	if (inside.exitCode !== 0) {
		throw new Error('Current directory is not a git repository')
	}

	const local = await $`git show-ref --verify --quiet ${`refs/heads/${branch}`}`.quiet()
	if (local.exitCode === 0) {
		const switched = await $`git switch ${branch}`.quiet()
		if (switched.exitCode !== 0) {
			const err =
				switched.stderr.toString().trim() || switched.stdout.toString().trim()
			throw new Error(err || `Checkout failed: ${branch}`)
		}
		return
	}

	const fetched = await $`git fetch origin ${branch}`.quiet()
	if (fetched.exitCode !== 0) {
		const err =
			fetched.stderr.toString().trim() || fetched.stdout.toString().trim()
		throw new Error(err || `Fetch failed: ${branch}`)
	}

	const created = await $`git switch -c ${branch} --track ${`origin/${branch}`}`.quiet()
	if (created.exitCode !== 0) {
		const fallback = await $`git switch ${branch}`.quiet()
		if (fallback.exitCode !== 0) {
			const err =
				created.stderr.toString().trim() ||
				fallback.stderr.toString().trim() ||
				created.stdout.toString().trim()
			throw new Error(err || `Checkout failed: ${branch}`)
		}
	}
}
