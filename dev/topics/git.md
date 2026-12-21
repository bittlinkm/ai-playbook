# Git

## Branches

- `feature/…`, `fix/…`, `chore/…` von `dev`, nie direkt auf `main` oder `dev` arbeiten.
- Vor jedem neuen Branch `git fetch`, dann `git log origin/dev..origin/main`. Hat `main` Commits, die `dev` fehlen: erst `dev` syncen, dann abzweigen.
- Projekt ohne `dev`: kurz darauf hinweisen, nicht selbst anlegen.

## Commits

- Conventional Commits, englisch.
- Selbstständig committen ist erlaubt.

## Pull Requests

- `feature/…` → PR nach `dev` → PR `dev` nach `main`.
- PRs öffnen ist erlaubt. Mergen erst nach Go, außer ein Batch ist ausdrücklich freigegeben. Ein Merge kann ein Deployment auslösen.

## Ausnahmen

- `claude-setup` hat nur `main`: Branches von `main`, PR nach `main`.
- Neues Repo: der erste Commit geht direkt auf `main` und `dev`.
- `main` → `dev` nachziehen, nach einem CMS-Commit oder Release-Merge: per Fast-Forward-Push, nie mit Force. Geht kein Fast-Forward, Sync-PR über einen eigenen Branch.
- Playbook: Release `dev` → `main` gesammelt am Ende einer Phase, mit Go.
