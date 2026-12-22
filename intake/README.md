# Intake drop zone

Put family materials here before you ask an agent to build the archive.

Accepted examples:

- scanned photos, letters, certificates, and maps
- PDFs of parish books, censuses, or wills
- a `.ged` GEDCOM export from Ancestry, FamilySearch, Gramps, or MyHeritage
- notes, interview transcripts, or a short family chronology

Then open this repository in Cursor, Claude Code, Codex, or another coding agent and say:

```text
Guide me through building my family tree with Open Lineage.
```

The agent will read this folder, write `public/data/my-family.json`, and keep scans in `public/data/artifacts/`. Those personal files are gitignored so they stay off a public fork.

This README and `.gitkeep` are the only intake files meant to be committed.
