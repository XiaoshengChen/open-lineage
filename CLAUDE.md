# Claude Code

Follow [AGENTS.md](./AGENTS.md) for every family-archive task in this repository.

When the person wants to build or extend their tree, use the guided workflow in that file:

1. Interview gently, one or two questions at a time.
2. Ingest `intake/` and run `npm run import:gedcom` when a `.ged` file is present.
3. Write `public/data/my-family.json`, then run `npm run validate:archive` and fix every error.
4. Start or refresh `npm run dev` so the archive auto-loads, then ask what to enrich next.

Keep private family files out of git. The drop zone and generated archive paths are already gitignored. Use loopback `npm run dev` for private archives; `npm run build` creates a demo-only production artifact. Never deploy the repository, `public/`, or `intake/`.
