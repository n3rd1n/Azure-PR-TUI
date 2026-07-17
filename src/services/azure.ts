import { $ } from 'bun'
import * as PrList from '../models/PrList.ts'
import * as RepoList from '../models/RepoList.ts'
import * as PrReviewerList from '../models/PrReviewerList.ts'
import * as ReviewerVote from '../models/ReviewerVote.ts'
import * as PrStatus from '../models/PrStatus.ts'

function requireEnv(name: string): string {
	const value = process.env[name]
	if (!value) {
		throw new Error(
			`${name} must be set (e.g. via .env). See .env.example.`
		)
	}
	return value
}

const ORG = requireEnv('AZDO_ORG')
const PROJECT = requireEnv('AZDO_PROJECT')
const PR_TOP = Number(process.env.AZDO_PR_TOP ?? 20)

export function prWebUrl(repository: string, prId: number, view?: 'files'): string {
	const base = `${ORG.replace(/\/$/, '')}/${encodeURIComponent(PROJECT)}/_git/${encodeURIComponent(repository)}/pullrequest/${prId}`
	return view === 'files' ? `${base}?_a=files` : base
}

export async function openUrl(url: string): Promise<void> {
	const result = await $`open ${url}`.quiet()
	if (result.exitCode !== 0) {
		const err = result.stderr.toString().trim() || result.stdout.toString().trim()
		throw new Error(err || `open failed: ${url}`)
	}
}

async function azJson<T>(args: string[]): Promise<T> {
	const result = await $`az ${args} --output json`.quiet()
	if (result.exitCode !== 0) {
		const err = result.stderr.toString().trim() || result.stdout.toString().trim()
		throw new Error(err || `az ${args.join(' ')} failed`)
	}
	return JSON.parse(result.stdout.toString()) as T
}

interface AzRepo {
	id: string
	name: string
	isDisabled?: boolean
}

interface AzReviewer {
	displayName?: string
	vote?: number
	isContainer?: boolean
	isRequired?: boolean
}

interface AzPr {
	pullRequestId: number
	title: string
	isDraft?: boolean
	status?: string
	mergeStatus?: string
	creationDate?: string
	createdBy?: { displayName?: string }
	reviewers?: AzReviewer[]
	sourceRefName?: string
	targetRefName?: string
}

function refToBranch(ref: string | undefined): string {
	if (!ref) return ''
	return ref.replace(/^refs\/heads\//, '')
}

function mapVote(vote: number | undefined): ReviewerVote.Type {
	const v = vote ?? 0
	if (v >= 5) return 'approved'
	if (v <= -5) return 'rejected'
	return 'pending'
}

function mapReviewers(reviewers: AzReviewer[] | undefined): PrReviewerList.Type {
	return (reviewers ?? [])
		.filter((r) => !r.isContainer)
		.map((r) => ({
			name: r.displayName ?? 'Unknown',
			vote: mapVote(r.vote),
			isRequired: r.isRequired ?? false,
		}))
}

function formatCreatedAt(iso: string | undefined): string {
	if (!iso) return '—'
	const d = new Date(iso)
	if (Number.isNaN(d.getTime())) return '—'
	const date = d.toLocaleDateString('en-GB', {
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
	})
	const time = d.toLocaleTimeString('en-GB', {
		hour: '2-digit',
		minute: '2-digit',
		hour12: false,
	})
	return `${date} ${time}`
}

export async function listRepos(): Promise<RepoList.Type> {
	const repos = await azJson<AzRepo[]>([
		'repos',
		'list',
		'--organization',
		ORG,
		'--project',
		PROJECT,
	])

	return repos
		.filter((r) => !r.isDisabled)
		.map((r) => ({ id: r.id, name: r.name }))
		.sort((a, b) => a.name.localeCompare(b.name))
}

export type PrChecksStatus = {
	passed: number
	total: number
	allPassed: boolean
}

interface AzPolicyEvaluation {
	status?: string
	configuration?: {
		isEnabled?: boolean
		isBlocking?: boolean
		type?: { displayName?: string }
	}
}

export async function getPrChecksStatus(prId: number): Promise<PrChecksStatus> {
	try {
		const evaluations = await azJson<AzPolicyEvaluation[]>([
			'repos',
			'pr',
			'policy',
			'list',
			'--id',
			String(prId),
			'--organization',
			ORG,
			'--project',
			PROJECT,
		])

		const blocking = evaluations.filter(
			(e) => e.configuration?.isEnabled && e.configuration?.isBlocking
		)
		const passed = blocking.filter((e) => e.status === 'approved').length
		return { passed, total: blocking.length, allPassed: passed === blocking.length }
	} catch {
		return { passed: 0, total: 0, allPassed: false }
	}
}

export async function listPullRequests(
	repository: string,
	status: PrStatus.Type
): Promise<PrList.Type> {
	const prs = await azJson<AzPr[]>([
		'repos',
		'pr',
		'list',
		'--organization',
		ORG,
		'--project',
		PROJECT,
		'--repository',
		repository,
		'--status',
		status,
		'--top',
		String(PR_TOP),
	])

	const mapped = prs.map((pr) => {
		const reviewers = mapReviewers(pr.reviewers)
		return {
			id: pr.pullRequestId,
			title: pr.title,
			createdBy: pr.createdBy?.displayName ?? 'Unknown',
			createdAt: formatCreatedAt(pr.creationDate),
			isDraft: Boolean(pr.isDraft),
			approved: reviewers.some((r) => r.vote === 'approved'),
			reviewers,
			status: (pr.status?.toLowerCase() as PrStatus.Type) || status,
			mergeStatus: pr.mergeStatus ?? 'notSet',
			checksAllPassed: null as boolean | null,
			sourceBranch: refToBranch(pr.sourceRefName),
			targetBranch: refToBranch(pr.targetRefName),
		}
	})

	const checksResults = await Promise.all(
		mapped.map((pr) => getPrChecksStatus(pr.id))
	)
	for (let i = 0; i < mapped.length; i++) {
		mapped[i]!.checksAllPassed = checksResults[i]!.allPassed
	}

	return mapped
}
