# AI ingestion workflow

Open Lineage is a local-first archive. You can turn a folder of scanned family papers into a working tree by asking Codex, Cursor, or Claude Code to emit one JSON file that matches the schema below.

The sample Hartwell archive in this repository is fictional. Use the same shape for a real family.

## 1. Gather the folder

Collect scans, photos, PDFs, and notes in one directory:

```text
family-scans/
  1548-york-baptism.jpg
  1682-la-rochelle-note.jpg
  1892-marriage-bond.pdf
  notes.md
```

Keep original filenames if they already contain a date or place. Do not upload private papers to a public model unless you are comfortable with that service’s retention policy.

## 2. Ask the model for a single archive

Paste this prompt, then attach or point the agent at the folder:

```text
You are building an Open Lineage archive.

Read every file in this folder. Extract people, relationships, dates, places,
events, and document transcriptions. Translate non-English text into English,
French, and Chinese when you can do so faithfully. If a fact is uncertain,
keep it in notes rather than inventing a date.

Return one JSON object that validates against the Open Lineage schema:
- people with fatherId / motherId / spouseIds
- places with latitude and longitude
- artifacts with parsedText in original, english, french, and chinese
- events linked to people, places, and artifacts
- chapters for a short family book, with numbered citations

Use stable kebab-case ids. Set rootPersonId to the living person the tree
should open on. Do not include commentary outside the JSON.
```

## 3. Schema

```json
{
  "id": "family-archive",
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

Open Lineage draws archival thumbnails from `visual`. You do not need image URLs. If you later host scans, keep the transcription and metadata in this JSON so the archive still works offline.

## 4. Import

1. Save the model output as `family-archive.json`.
2. Run `npm run dev`.
3. Open the **Family Tree** menu and choose **Import JSON**.
4. Walk Tree, Artifacts, Timeline, Places, and Summary. Fix any swapped parents or missing places, then **Export JSON** as the canonical copy.

GEDCOM remains available for trees coming from Ancestry, FamilySearch, Gramps, or MyHeritage. GEDCOM carries people and families; JSON carries the full archive, including documents, translations, events, and chapters.

## 5. Review checklist

- Every `fatherId` / `motherId` points at a real person.
- The root person is the one you want at the center of the fan chart.
- Places used by events have coordinates.
- Each artifact transcription is labeled with its original language.
- Citations in chapters point at artifact ids.
- Uncertain claims live in `notes`, not in invented dates.
