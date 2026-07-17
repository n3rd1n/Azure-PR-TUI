import { createCliRenderer } from '@opentui/core'
import { COLORS, loadConfig } from './config.ts'
import { mountMain } from './screens/Main.ts'

export async function startApp(): Promise<void> {
	await loadConfig()
	const renderer = await createCliRenderer({
		exitOnCtrlC: true,
		backgroundColor: COLORS.bg,
	})
	await mountMain(renderer)
}

startApp().catch((err) => {
	console.error(err)
	process.exit(1)
})
