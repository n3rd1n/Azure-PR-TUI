import { COLORS } from '../config.ts'

export type Type = "active" | "completed" | "abandoned"

export function create(): Type {
    return "active"
}

export function statusIconColor(status: Type): string {
	switch (status) {
		case 'completed':
			return COLORS.statusCompleted
		case 'abandoned':
			return COLORS.statusAbandoned
		default:
			return COLORS.statusActive
	}
}