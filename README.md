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

## How to use

### Build Your Own Tree with an AI Agent (Recommended)

1. Clone and install:

```bash
git clone https://github.com/XiaoshengChen/open-lineage.git
cd open-lineage
npm install
```

2. Optionally drop scans, photos, letters, PDFs, notes, or a `.ged` GEDCOM file into [`intake/`](intake/README.md). You can also start from conversation alone.

3. Open the repository in **Cursor**, **Claude Code**, **Codex**, **Windsurf**, or another coding agent and paste:

```text
Guide me through building my family tree with Open Lineage.
```

The agent reads `AGENTS.md` or `CLAUDE.md`, interviews you a question or two at a time, writes `public/data/my-family.json`, and runs `npm run validate:archive` until the file is sound. The app auto-loads that archive, so you can refresh and see your own tree without clicking **Import JSON**. Personal files in `intake/` and `public/data/` are gitignored. Run `npm run dev` on your own computer to auto-load them. Do not expose the local development server to the public internet.

The longer schema and prompt live in [docs/ai-workflow.md](docs/ai-workflow.md).

### Explore the Demo

```bash
npm install
npm run dev
```

Open the local URL Vite prints. The fictional Hartwell archive is ready immediately, including pedigree collapse, translated transcriptions, and a 19-generation depth control. Use the **Family Tree** menu to switch between **Hartwell Demo** and **My Family Archive**.

To make a **public demo-only** production build (does not include local family files):

```bash
npm run build
npm run preview
```

Production preview shows the fictional demo in a fresh browser, even on a populated workstation. It refuses older output with unexpected top-level files until rebuilt. Continue using `npm run dev` for the private archive.

### Import GEDCOM / JSON manually

Most genealogy apps can export GEDCOM (`.ged`):

- Ancestry: Tree Settings → Export Tree
- FamilySearch: download a GEDCOM of the people you can export
- Gramps: Family Trees → Export → GEDCOM
- MyHeritage: Family Tree → Export to GEDCOM

In Open Lineage, open the **Family Tree** menu and choose **Import GEDCOM**. The file becomes **My Family Archive** and is saved in the browser. GEDCOM carries people, sexes, dates, and family links. Documents, translations, and chapters travel more completely in JSON.

Choose **Import JSON** for a full Open Lineage archive: people, places, artifacts, events, and chapters. **Export JSON** writes the current archive back out. **Export GEDCOM** writes a portable tree for other genealogy software.

**Reset to demo** restores the Hartwell sample and clears the local user tree.

### CLI Commands

```bash
npm run init:family
npm run import:gedcom -- intake/family.ged
npm run validate:archive
npm test
npm run typecheck
```

- `init:family` creates a blank `public/data/my-family.json` if it does not exist. Pass `--force` to overwrite.
- `import:gedcom` converts a `.ged` file into an Open Lineage JSON archive. The default output is `public/data/my-family.json`.
- `validate:archive` checks schema, references, dates, coordinates, and local image files. It prints structured errors and exits non-zero on failure. With no path, it validates `public/data/my-family.json` when present, otherwise the Hartwell demo archive.

Unit tests cover GEDCOM parse/export round-trips, archive validation, GEDCOM-to-archive conversion, and the multi-path pedigree finder used when cousin marriage collapses a tree.

### Hosting / Privacy

The app is a static Vite + React + TypeScript frontend. Publish the demo build from a clean checkout on GitHub Pages, Vercel, Netlify, or another static host. Deploy only freshly built `dist/` (never the repository, `public/`, or `intake/`). `vite.config.ts` uses a relative base so the build can live in a subdirectory. The build disables copying the local public directory and includes only the known non-personal world map from it. Rebuild before deployment; this cannot remove files uploaded by an older release.

Edits stay in `localStorage` on your machine. There is no backend and no account. The Places view uses a bundled Natural Earth world map, so the archive remains usable offline. Keep real family records in the gitignored `intake/` and `public/data/` paths, available only through your loopback development server. The production build does not access the local-intake URL. A Git ignore rule alone does not protect files from static hosting. JSON export retains references to scans rather than embedding their bytes, so back up the exported JSON together with the original scan files.

## License

Open Lineage is released under the [MIT License](LICENSE).

Copyright and permission notices are in that file. You may use, copy, modify, and distribute the software, including commercially, provided the MIT copyright notice and permission notice are included.
