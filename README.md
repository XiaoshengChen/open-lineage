# Open Lineage

Open Lineage is an open-source, local-first family tree and historical archive. It turns people, documents, dates, and places into one quiet reading room: a radial fan chart, a document library, a timeline, a clustered map, and a family book.

The sample Hartwell archive is fictional. It is built so the tools can be tried immediately, including pedigree collapse, translated transcriptions, and a 19-generation depth control.

## Inspiration and credit

This project is inspired by **Tyler Beauchamp ([@TylerJBeauchamp](https://x.com/TylerJBeauchamp))** and his 19-generation family tree demo. Tyler designed and shared a family archive built from thousands of historical documents, some dating to the 1500s, organized across time and place. His original post is here: [https://x.com/TylerJBeauchamp/status/2135126507156906114](https://x.com/TylerJBeauchamp/status/2135126507156906114).

Tyler’s demo set the design direction and vision for Open Lineage: warm paper, restrained type, a fan of ancestors, documents you can actually read, and a book a family can sit down with. Open Lineage is an independent open-source implementation of that idea. It is not affiliated with Tyler Beauchamp.

## Features

- **Tree.** A semi-circular fan chart grows upward from the selected root person. Branches are color-coded, names appear as you zoom, and any person can become the new root. Depth can be set to 5, 8, 12, or 19 generations.
- **Person drawer.** Story, Family, Sources, and Notes, with artifact thumbnails, life events, and every pedigree path back to the root.
- **Artifacts.** Gallery and Index views, category filters, and a dark document viewer with keyboard navigation, zoom, metadata, parsed text, and Original / English / French / Chinese translations.
- **Timeline.** A chronological feed of stories and events, with artifact thumbnails and person tags.
- **Places.** A light world map with clustered markers that split as you zoom, plus a location drawer of people and events.
- **Summary.** An editorial family book with citations, illustrations, print/PDF export, and Markdown or JSON download.
- **Portability.** Local storage, reset-to-demo, GEDCOM import/export, and JSON archive import/export.
- **Search and add.** `⌘K` / `Ctrl+K` searches people, artifacts, events, and places. The `+` button adds a person, artifact, or event.

## Screenshots

![Fan chart](docs/screenshots/tree.png)

![Person drawer](docs/screenshots/person-drawer.png)

![Artifact gallery](docs/screenshots/artifacts.png)

![Document viewer](docs/screenshots/artifact-viewer.png)

![Timeline](docs/screenshots/timeline.png)

![Places map](docs/screenshots/places.png)

![Location drawer](docs/screenshots/places-drawer.png)

![Family book](docs/screenshots/summary.png)

## Quick start

```bash
npm install
npm run dev
```

Then open the local URL Vite prints. To make a production build:

```bash
npm run build
npm run preview
```

The app is a static Vite + React + TypeScript frontend. It can be hosted on GitHub Pages, Vercel, Netlify, or any static file host. `vite.config.ts` uses a relative base so the build can live in a subdirectory.

## Tests

```bash
npm test
npm run typecheck
```

Unit tests cover GEDCOM parse/export round-trips and the multi-path pedigree finder used when cousin marriage collapses a tree.

## Import a real tree

### GEDCOM

Most genealogy apps can export GEDCOM (`.ged`):

- Ancestry: Tree Settings → Export Tree
- FamilySearch: download a GEDCOM of the people you can export
- Gramps: Family Trees → Export → GEDCOM
- MyHeritage: Family Tree → Export to GEDCOM

In Open Lineage, open the **Family Tree** menu and choose **Import GEDCOM**. The file becomes **My tree** and is saved in the browser. GEDCOM carries people, sexes, dates, and family links. Documents, translations, and chapters travel more completely in JSON.

### JSON archive

Choose **Import JSON** for a full Open Lineage archive: people, places, artifacts, events, and chapters. **Export JSON** writes the current archive back out. **Export GEDCOM** writes a portable tree for other genealogy software.

**Reset to demo** restores the Hartwell sample and clears the local user tree.

## AI document ingestion

If you have a folder of scans, letters, and notes, use the schema and prompt in [docs/ai-workflow.md](docs/ai-workflow.md). The workflow is meant for Codex, Cursor, Claude Code, or a similar coding agent: extract people and sources, keep uncertain claims in notes, and emit one JSON archive you can import.

## Data and privacy

Edits stay in `localStorage` on your machine. There is no backend and no account. The Places view uses a bundled Natural Earth world map, so the archive remains usable offline.

## License

Open Lineage is released under the [MIT License](LICENSE).

Copyright and permission notices are in that file. You may use, copy, modify, and distribute the software, including commercially, provided the MIT copyright notice and permission notice are included.
