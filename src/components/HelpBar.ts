import { TextRenderable, type CliRenderer } from '@opentui/core'
import { COLORS } from '../config.ts'
import * as FocusPane from '../models/FocusPane.ts'

const HELP_REPOS = ' j/k navigate · Enter/Tab → PRs · p pin · r reload · q quit '
const HELP_PRS = ' j/k navigate · h/l tabs · Enter branch · Esc → Repos · r reload · o/f browser · q quit '

export type HelpBar = {
	renderable: TextRenderable
	update: (focus: FocusPane.Type) => void
}

export function createHelpBar(renderer: CliRenderer): HelpBar {
	const renderable = new TextRenderable(renderer, {
		id: 'help',
		content: HELP_REPOS,
		fg: COLORS.muted,
		height: 1,
	})

	function update(focus: FocusPane.Type) {
		renderable.content = focus === 'repos' ? HELP_REPOS : HELP_PRS
	}

	return { renderable, update }
}
