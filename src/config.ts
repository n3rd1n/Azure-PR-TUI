import { homedir } from 'os'
import { join } from 'path'
import { DEFAULT_COLORS } from './constants/colors.ts'
import { DEFAULT_ICONS } from './constants/icons.ts'

export const COLORS = { ...DEFAULT_COLORS }
export const ICONS = { ...DEFAULT_ICONS }

export const CONFIG_DIR = join(homedir(), '.config', 'az-pr')
export const CONFIG_PATH = join(CONFIG_DIR, 'config.json')

export type AzureSettings = {
	org: string
	project: string
	prTop: number
}

let azure: AzureSettings | null = null

export function getAzureSettings(): AzureSettings {
	if (!azure) {
		throw new Error('Config not loaded — call loadConfig() first')
	}
	return azure
}

function readString(data: Record<string, unknown>, key: string): string | undefined {
	const value = data[key]
	return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function readPositiveInt(
	data: Record<string, unknown>,
	key: string
): number | undefined {
	const value = data[key]
	if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
		return Math.floor(value)
	}
	if (typeof value === 'string' && value.trim()) {
		const n = Number(value)
		if (Number.isFinite(n) && n > 0) return Math.floor(n)
	}
	return undefined
}

export async function loadConfig(): Promise<void> {
	let fileData: Record<string, unknown> = {}

	try {
		const file = Bun.file(CONFIG_PATH)
		if (await file.exists()) {
			fileData = (await file.json()) as Record<string, unknown>
		}
	} catch {
		// Config file is optional until org/project are resolved
	}

	if (fileData.colors && typeof fileData.colors === 'object') {
		for (const [key, value] of Object.entries(
			fileData.colors as Record<string, unknown>
		)) {
			if (key in COLORS && typeof value === 'string') {
				;(COLORS as Record<string, string>)[key] = value
			}
		}
	}
	if (fileData.icons && typeof fileData.icons === 'object') {
		for (const [key, value] of Object.entries(
			fileData.icons as Record<string, unknown>
		)) {
			if (key in ICONS && typeof value === 'string') {
				;(ICONS as Record<string, string>)[key] = value
			}
		}
	}

	const org = readString(fileData, 'org') || ''
	const project = readString(fileData, 'project') || ''
	const prTop = readPositiveInt(fileData, 'prTop') || 20

	if (!org || !project) {
		throw new Error(
			`Azure DevOps org/project missing.\n` +
				`Set "org" and "project" in ${CONFIG_PATH}`
		)
	}

	azure = { org, project, prTop }
}
