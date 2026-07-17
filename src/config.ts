import { homedir } from 'os'
import { join } from 'path'
import { DEFAULT_COLORS } from './constants/colors.ts'
import { DEFAULT_ICONS } from './constants/icons.ts'

export const COLORS = { ...DEFAULT_COLORS }
export const ICONS = { ...DEFAULT_ICONS }

const CONFIG_PATH = join(homedir(), '.config', 'az-pr', 'config.json')

export async function loadConfig(): Promise<void> {
	try {
		const file = Bun.file(CONFIG_PATH)
		if (!(await file.exists())) return
		const data = (await file.json()) as Record<string, unknown>
		if (data.colors && typeof data.colors === 'object') {
			for (const [key, value] of Object.entries(
				data.colors as Record<string, unknown>
			)) {
				if (key in COLORS && typeof value === 'string') {
					;(COLORS as Record<string, string>)[key] = value
				}
			}
		}
		if (data.icons && typeof data.icons === 'object') {
			for (const [key, value] of Object.entries(
				data.icons as Record<string, unknown>
			)) {
				if (key in ICONS && typeof value === 'string') {
					;(ICONS as Record<string, string>)[key] = value
				}
			}
		}
	} catch {
		// Config is optional
	}
}
