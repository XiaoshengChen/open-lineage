import type { Archive } from '../types'

export function createBlankArchive(): Archive {
  return {
    id: 'user-tree',
    title: 'My Family Tree',
    subtitle: 'A blank archive ready for your people, documents, and places.',
    rootPersonId: 'you',
    people: [
      {
        id: 'you',
        givenName: 'Your',
        surname: 'Name',
        sex: 'U',
        bio: 'Start here. Add parents, partners, documents, and the places that held a life.',
        spouseIds: [],
        artifactIds: [],
      },
    ],
    places: [],
    artifacts: [],
    events: [],
    chapters: [
      {
        id: 'welcome',
        kicker: 'Open Lineage · A blank book',
        title: 'Begin the archive',
        paragraphs: [
          'This tree is empty on purpose. Add a parent, import a GEDCOM file from Ancestry, FamilySearch, Gramps, or MyHeritage, or ask a coding agent to write public/data/my-family.json.',
          'Every person you add can carry a story, sources, and notes. The fan chart, timeline, map, and family book will grow with the records.',
        ],
        citations: [],
      },
    ],
  }
}
