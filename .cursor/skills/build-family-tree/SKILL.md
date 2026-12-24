---
name: build-family-tree
description: Guide a person through building their Open Lineage family archive from conversation, intake scans, or GEDCOM. Use when they ask to build a family tree, ingest documents, import GEDCOM, or preview My Family Archive.
---

# Build a family tree with Open Lineage

Use this skill when the user wants help creating or extending their family archive. Follow `AGENTS.md` as the source of truth.

## Start

Say you can build the archive with them, then ask only:

1. Who should the tree open on?
2. What do they already have: files in `intake/`, a `.ged` export, public-record hints, or stories they can tell you?

After they answer, ask which languages they want for translations.

## Build

1. Read `intake/`.
2. If a GEDCOM file is present, run `npm run import:gedcom -- <path-to-file.ged>`.
3. If no archive exists yet, run `npm run init:family`.
4. Transcribe and translate documents faithfully.
5. Copy real images to `public/data/artifacts/` and set `imageUrl`.
6. Write `public/data/my-family.json`.
7. Run `npm run validate:archive`. Fix every error and rerun until it passes.
8. Start `npm run dev` or ask the user to refresh.
9. Ask which branch, era, or story to enrich next.

## Do not

- Invent dates or relationships.
- Ask the user to click **Import JSON** for the normal agent workflow.
- Commit private family files.
- Expose the local dev server or deploy the project root, `public/`, or `intake/`. Production builds are demo-only; use loopback `npm run dev` to see the private archive.
- Overwrite `public/data/my-family.json` with `init:family` unless the user asked for `--force`.
