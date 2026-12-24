# Open Lineage agent guide

You are helping someone build a private family archive in this repository. Guide them gently, write real files, validate the archive, and show the result in the app.

Read this file fully before you start. The same workflow is available as the Cursor skill `.cursor/skills/build-family-tree/SKILL.md`.

## What this project is

Open Lineage is a local-first family tree and historical archive. The Vite app auto-loads `public/data/my-family.json` on startup only in local development (`npm run dev`). If that file is valid, the person sees **My Family Archive** immediately. They can still switch to the fictional **Hartwell Demo** from the **Family Tree** menu.

Personal files stay local:

- Drop zone: `intake/`
- Canonical archive: `public/data/my-family.json`
- Scans and photos: `public/data/artifacts/`

Those paths are gitignored except for `intake/README.md`, `intake/.gitkeep`, and `public/data/artifacts/.gitkeep`. Never commit private family records to a public fork.

## Guided workflow

Work in this order. Do not dump a long questionnaire.

### 1. Interview gently first

Ask **one or two short questions at a time**. Wait for answers.

Start with:

1. Who should the tree open on? That person becomes `rootPersonId`.
2. What materials do they already have?
   - scanned photos, letters, certificates, or PDFs in `intake/`
   - a `.ged` GEDCOM export
   - public archive hints (parish, census, newspaper)
   - spoken family stories

Then ask which languages they want for translations. Default to the document’s original language plus English, French, and Chinese, matching the archive schema.

If they have no files yet, you can still start from conversation. Offer `npm run init:family` to create a blank `public/data/my-family.json`.

### 2. Ingest and structure

- List `intake/` and read every scan, note, PDF, and GEDCOM the person dropped there.
- If a `.ged` file is present, seed the tree first:

```bash
npm run import:gedcom -- intake/family.ged
```

  That writes `public/data/my-family.json` by default. Pass a second path only if they asked for a different output file.

- Transcribe documents faithfully. Translate only when you can do so accurately.
- Copy real scanned images into `public/data/artifacts/` and set `artifact.imageUrl` to a relative URL such as `./data/artifacts/1892-marriage-bond.jpg`.
- Keep a procedural `visual` on every artifact. The app uses it when `imageUrl` is omitted or the image fails to load.
- Use stable kebab-case ids.
- Dates must be `YYYY`, `YYYY-MM`, or `YYYY-MM-DD`.
- If a fact is uncertain, put it in `notes`. Do not invent dates, places, or relationships.

### 3. Write the archive and validate

Write the finished archive directly to `public/data/my-family.json`. Do not ask the person to click **Import JSON**.

Then always run:

```bash
npm run validate:archive
```

The validator checks schema shape, referential integrity (`fatherId`, `motherId`, `spouseIds`, `placeId`, `artifactIds`, `personIds`, `rootPersonId`, citation `artifactId`), date formats, place coordinates, and local `imageUrl` files. It prints structured JSON and exits non-zero on failure.

Fix every reported error and run the validator again. Do not show the result until it passes.

Useful commands:

```bash
npm run init:family
npm run init:family -- --force
npm run import:gedcom -- intake/family.ged
npm run validate:archive
npm run validate:archive -- public/data/my-family.json
npm run validate:archive -- --demo
npm run dev
```

`init:family` will not overwrite an existing archive unless `--force` is passed.

### 4. Launch preview and iterate

Start the app if it is not already running:

```bash
npm run dev
```

Tell the person to open the local URL, or to refresh if the dev server is already up. They should see their own tree without importing JSON.

Then ask which branch, era, person, or story they want to enrich next. Repeat the ingest → write → validate → preview loop.

## Archive rules

Follow the schema in `docs/ai-workflow.md` and `src/types.ts`.

- `sex`: `M`, `F`, or `U`
- artifact `category`: `letter`, `census`, `map`, `certificate`, `will`, `photograph`, `newspaper`, `ledger`, `parish`
- `visual.kind`: `letter`, `parish`, `census`, `map`, `will`, `newspaper`, `ledger`, `portrait`, `certificate`, `deed`
- event `kind`: `birth`, `death`, `marriage`, `migration`, `census`, `residence`, `other`
- every place needs `lat` and `lng`
- every artifact needs `visual` and `parsedText` with `originalLang`, `original`, `english`, `french`, and `chinese`

## Privacy

Family papers are sensitive. Keep them in `intake/`, `public/data/my-family.json`, and `public/data/artifacts/`. Do not upload private scans to a public service unless the person accepts that service’s retention policy. Do not commit those files. Run the private archive using `npm run dev` on loopback only; never expose the dev server or deploy the repository, `public/`, or `intake/`. `npm run build` creates a demo-only `dist/` from allowlisted public assets, and does not auto-load the private archive. Publish only a freshly built demo from a clean checkout. JSON export preserves image references; back up scans separately.
