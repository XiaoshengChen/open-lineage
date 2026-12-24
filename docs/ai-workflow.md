# AI ingestion workflow

Open Lineage is a local-first archive. The smoothest path is to open this repository in Codex, Cursor, Claude Code, Windsurf, or a similar coding agent and let it follow `AGENTS.md`.

The app auto-loads `public/data/my-family.json` on startup in local development (`npm run dev`). After the agent writes that file and `npm run validate:archive` passes, refresh the browser to see **My Family Archive**. **Import JSON** is still available for a one-off file.

The sample Hartwell archive in this repository is fictional. Use the same shape for a real family.

## 1. Gather the folder

Drop scans, photos, PDFs, GEDCOM files, and notes into `intake/`:

```text
intake/
  1548-york-baptism.jpg
  1682-la-rochelle-note.jpg
  1892-marriage-bond.pdf
  family.ged
  notes.md
```

Keep original filenames if they already contain a date or place. Do not upload private papers to a public model unless you are comfortable with that service’s retention policy.

`intake/` and `public/data/` personal files are gitignored. Production builds also exclude this directory independently of Git, and do not fetch the private archive URL. Keep the local dev server on loopback. Publish only a fresh demo `dist/`, never these local folders or the repository.

## 2. Ask the agent to build the archive

Paste this prompt:

```text
Guide me through building my family tree with Open Lineage.
```

The agent should interview you briefly, read `intake/`, and write the archive for you. If you prefer a more explicit prompt:

```text
You are building an Open Lineage archive.

Read every file in intake/. If a .ged file is present, run
npm run import:gedcom -- <file> first. Extract people, relationships,
dates, places, events, and document transcriptions. Translate non-English
text into the languages I asked for when you can do so faithfully.
If a fact is uncertain, keep it in notes rather than inventing a date.

Copy real scans into public/data/artifacts/ and set artifact.imageUrl
to a relative URL such as ./data/artifacts/1892-marriage-bond.jpg.
Keep a procedural visual on every artifact as a fallback.

Write one JSON object to public/data/my-family.json that validates
against the Open Lineage schema, then run npm run validate:archive
and fix every reported error.
```

## 3. Schema

```json
{
  "id": "my-family",
  "title": "The Family Archive",
  "subtitle": "Short description",
  "rootPersonId": "person-id",
  "people": [
    {
      "id": "person-id",
      "givenName": "Clara",
      "surname": "Hartwell",
      "sex": "F",
      "birthDate": "1994",
      "deathDate": null,
      "birthPlaceId": "boston",
      "deathPlaceId": null,
      "bio": "Short narrative biography.",
      "notes": "Optional private notes.",
      "fatherId": "father-id",
      "motherId": "mother-id",
      "spouseIds": [],
      "artifactIds": ["artifact-id"]
    }
  ],
  "places": [
    {
      "id": "boston",
      "name": "Boston",
      "region": "Massachusetts",
      "country": "United States",
      "lat": 42.36,
      "lng": -71.06
    }
  ],
  "artifacts": [
    {
      "id": "artifact-id",
      "title": "Parish baptism",
      "category": "parish",
      "date": "1548-03-12",
      "placeId": "york",
      "description": "What the document is and why it matters.",
      "personIds": ["person-id"],
      "imageUrl": "./data/artifacts/1548-york-baptism.jpg",
      "visual": {
        "kind": "parish",
        "seed": 12,
        "heading": "Parish baptism",
        "lines": ["First line of the transcription"]
      },
      "parsedText": {
        "originalLang": "en",
        "original": "Original transcription",
        "english": "English translation",
        "french": "Traduction française",
        "chinese": "中文译文"
      }
    }
  ],
  "events": [
    {
      "id": "event-id",
      "title": "A baptism in York",
      "date": "1548-03-12",
      "placeId": "york",
      "description": "Narrative of the event.",
      "personIds": ["person-id"],
      "artifactIds": ["artifact-id"],
      "kind": "birth",
      "story": true,
      "era": "Tudor England"
    }
  ],
  "chapters": [
    {
      "id": "chapter-1",
      "kicker": "Family · Chapter 1 · 1548",
      "title": "Ink in the parish book",
      "paragraphs": ["A paragraph with a citation.¹"],
      "citations": [{ "n": 1, "artifactId": "artifact-id", "note": "Parish baptism, 1548." }],
      "illustrationArtifactId": "artifact-id",
      "mapPlaceIds": ["york"]
    }
  ]
}
```

Allowed values:

- `sex`: `M`, `F`, or `U`
- `category`: `letter`, `census`, `map`, `certificate`, `will`, `photograph`, `newspaper`, `ledger`, `parish`
- `visual.kind`: `letter`, `parish`, `census`, `map`, `will`, `newspaper`, `ledger`, `portrait`, `certificate`, `deed`
- `kind` on events: `birth`, `death`, `marriage`, `migration`, `census`, `residence`, `other`
- dates: `YYYY`, `YYYY-MM`, or `YYYY-MM-DD`

`imageUrl` is optional. When it is present, the gallery, timeline, person drawer, family book, and document viewer show the real scan. If the image is missing or fails to load, Open Lineage falls back to the procedural SVG `visual`.

## 4. CLI helpers

```bash
npm run init:family
npm run import:gedcom -- intake/family.ged
npm run validate:archive
npm run dev
```

- `init:family` writes a blank `public/data/my-family.json` if none exists. Pass `--force` to overwrite.
- `import:gedcom` converts a `.ged` file into an Open Lineage archive. The default output is `public/data/my-family.json`.
- `validate:archive` checks schema, references, dates, coordinates, and local image files. It exits non-zero on failure. With no path, it validates `public/data/my-family.json` when that file exists, otherwise the Hartwell demo archive.

## 5. Preview

1. Run `npm run validate:archive` and fix any errors.
2. Run `npm run dev`.
3. Open the local URL. The app fetches `./data/my-family.json` and opens **My Family Archive**.
4. Use the **Family Tree** menu to switch between **My Family Archive** and the **Hartwell Demo**.
5. Walk Tree, Artifacts, Timeline, Places, and Summary. Ask the agent to enrich the next branch or story.

GEDCOM remains available for trees coming from Ancestry, FamilySearch, Gramps, or MyHeritage. GEDCOM carries people and families; JSON carries archive metadata, transcriptions, translations, events, chapters, and image references, not the actual scan bytes. Back up the corresponding scan files alongside it.

## 6. Review checklist

- Every `fatherId` / `motherId` points at a real person.
- The root person is the one you want at the center of the fan chart.
- Places used by events have coordinates.
- Each artifact transcription is labeled with its original language.
- Real scans live in `public/data/artifacts/` and `imageUrl` points at them.
- Citations in chapters point at artifact ids.
- Uncertain claims live in `notes`, not in invented dates.
- `npm run validate:archive` exits 0.
