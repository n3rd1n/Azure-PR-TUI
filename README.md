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
cp .env.example .env   # set AZDO_ORG and AZDO_PROJECT
bun start
```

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

## Environment

Configure via a `.env` file (loaded automatically by Bun; see `.env.example`).

| Variable | Required | Default |
| --- | --- | --- |
| `AZDO_ORG` | yes | – |
| `AZDO_PROJECT` | yes | – |
| `AZDO_PR_TOP` | no | `20` |

## Dependencies (pinned, ≥ 4 weeks old as of 2026-07-14)

| Package | Version | Published |
| --- | --- | --- |
| `@opentui/core` | `0.3.4` | 2026-06-07 |
| `typescript` | `5.8.3` | 2025-04-05 |
| `@types/bun` | `1.3.14` | 2026-05-13 |
