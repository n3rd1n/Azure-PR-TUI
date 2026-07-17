# Azure-PR-TUI

Terminal UI for Azure DevOps pull requests (OpenTUI).

## Prerequisites

- [Bun](https://bun.sh) ≥ 1.3
- Azure CLI (`az`) with the DevOps extension and a valid login

```bash
az login
az devops configure --defaults organization=https://dev.azure.com/<your-org> project=<your-project>
```

## Getting started

```bash
bun install
mkdir -p ~/.config/az-pr
cat > ~/.config/az-pr/config.json << 'EOF'
{
  "org": "https://dev.azure.com/<your-org>",
  "project": "<your-project>"
}
EOF
bun start
```

After that you can start from any directory (e.g. `bun ~/git/Azure-PR-TUI/index.ts`).

## Controls

| Key | Action |
| --- | --- |
| `j` / `k` | Move up/down in the focused panel |
| `p` | Pin/unpin repo (left column, selected repo) |
| `Enter` | Switch focus between repos and PRs |
| `h` / `l` | Focus/tabs (left→right, tab navigation) |
| `o` | Open PR overview in the browser (right column) |
| `f` | Open PR files in the browser (right column) |
| `q` / `Ctrl+C` | Quit |

Pinned repos (`★`) appear alphabetically at the top. Pins are stored in `~/.config/az-pr/state.json`.

## Configuration

`~/.config/az-pr/config.json`

```json
{
  "org": "https://dev.azure.com/<your-org>",
  "project": "<your-project>",
  "prTop": 20
}
```

`prTop` is optional (default: `20`).

## Dependencies (pinned, ≥ 4 weeks old as of 2026-07-14)

| Package | Version | Published |
| --- | --- | --- |
| `@opentui/core` | `0.3.4` | 2026-06-07 |
| `typescript` | `5.8.3` | 2025-04-05 |
| `@types/bun` | `1.3.14` | 2026-05-13 |
