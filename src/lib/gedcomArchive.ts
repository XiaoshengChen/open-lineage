import type { Archive } from '../types'
import { parseGedcom } from './gedcom'

export function gedcomToArchive(text: string, sourceName = 'GEDCOM'): Archive {
  const parsed = parseGedcom(text)
  const label = sourceName.replace(/\.ged$/i, '').replace(/[-_]+/g, ' ').trim() || 'Imported'
  return {
    ...parsed,
    id: 'my-family',
    title: `${label} family archive`,
    subtitle: `Imported from ${sourceName}`,
    chapters: parsed.chapters.length
      ? parsed.chapters
      : [
          {
            id: 'imported-gedcom',
            kicker: 'Open Lineage · GEDCOM import',
            title: 'A tree from GEDCOM',
            paragraphs: [
              'This archive was imported from a GEDCOM file. People and family links are in place. Add documents, places, translations, and stories to fill the book.',
            ],
            citations: [],
          },
        ],
  }
}

export function gedcomToArchiveJson(text: string, sourceName = 'GEDCOM'): string {
  return `${JSON.stringify(gedcomToArchive(text, sourceName), null, 2)}\n`
}
