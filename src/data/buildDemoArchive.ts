import type {
  Archive,
  Artifact,
  BranchId,
  Chapter,
  LifeEvent,
  Person,
  Sex,
} from '../types'
import { DEMO_PLACES } from './places'

const GIVEN_M = [
  'William', 'Thomas', 'John', 'Edward', 'Henry', 'Richard', 'Robert', 'James',
  'Charles', 'George', 'Samuel', 'Daniel', 'Joseph', 'Benjamin', 'Nicholas', 'Peter',
  'Francis', 'Hugh', 'Walter', 'Stephen', 'Martin', 'Paul', 'Andrew', 'Philip',
]
const GIVEN_F = [
  'Margaret', 'Elizabeth', 'Anne', 'Mary', 'Catherine', 'Alice', 'Joan', 'Helen',
  'Sarah', 'Jane', 'Ruth', 'Clara', 'Louise', 'Martha', 'Ellen', 'Frances',
  'Isabel', 'Dorothy', 'Agnes', 'Susannah', 'Hannah', 'Rebecca', 'Lydia', 'Marie',
]
const SURNAMES: Record<Exclude<BranchId, 'root'>, string[]> = {
  paternalA: ['Hartwell', 'Hartwell', 'Hartwell', 'Calder'],
  paternalB: ['Voss', 'Voss', 'Dekker', 'Brenner'],
  maternalA: ['Moreau', 'Moreau', 'Lefevre', 'Gagnon'],
  maternalB: ['Alden', 'Alden', 'Phelps', 'Winslow'],
}

const BRANCH_PLACES: Record<Exclude<BranchId, 'root'>, string[]> = {
  paternalA: ['york', 'norwich', 'bristol', 'boston', 'hartford', 'albany', 'chicago'],
  paternalB: ['amsterdam', 'leiden', 'hamburg', 'philadelphia', 'lancaster', 'nyc', 'milwaukee'],
  maternalA: ['la-rochelle', 'rouen', 'dieppe', 'quebec', 'montreal', 'boston', 'halifax'],
  maternalB: ['plymouth', 'london', 'salem', 'boston', 'hartford', 'richmond', 'charleston'],
}

function pick<T>(list: T[], n: number): T {
  return list[Math.abs(n) % list.length]
}

function hashId(id: string): number {
  let hash = 0
  for (let i = 0; i < id.length; i += 1) hash = (hash * 33 + id.charCodeAt(i)) >>> 0
  return hash
}

function yearForGeneration(generation: number): number {
  return 1994 - generation * 27
}

function makePerson(
  id: string,
  givenName: string,
  surname: string,
  sex: Sex,
  birthYear: number,
  placeId: string,
  bio: string,
): Person {
  const deathYear = birthYear + 62 + (id.length % 14)
  return {
    id,
    givenName,
    surname,
    sex,
    birthDate: String(birthYear),
    deathDate: birthYear > 1940 ? undefined : String(Math.min(deathYear, 2022)),
    birthPlaceId: placeId,
    deathPlaceId: placeId,
    bio,
    spouseIds: [],
    artifactIds: [],
  }
}

export function buildDemoArchive(): Archive {
  const people: Person[] = []
  const byId = new Map<string, Person>()

  const add = (person: Person) => {
    people.push(person)
    byId.set(person.id, person)
    return person
  }

  const root = add(
    makePerson(
      'clara',
      'Clara',
      'Hartwell',
      'F',
      1994,
      'boston',
      'Clara Hartwell is a conservator of paper in Boston. She began this archive after finding a packet of Moreau letters in her grandmother’s cedar chest, then followed the Hartwell, Voss, Moreau, and Alden lines back through parish books, passenger lists, and county deeds.',
    ),
  )
  root.deathDate = undefined

  const father = add(
    makePerson(
      'james',
      'James',
      'Hartwell',
      'M',
      1966,
      'chicago',
      'James Hartwell taught shop and mechanical drawing in Chicago, and spent weekends copying inscriptions from family Bibles into a green ledger that Clara still uses as an index.',
    ),
  )
  const mother = add(
    makePerson(
      'amelie',
      'Amélie',
      'Moreau',
      'F',
      1968,
      'montreal',
      'Amélie Moreau grew up between Montréal and Boston. She kept the French side of the family in letters, recipes, and a box of cartes de visite labeled in a careful schoolgirl hand.',
    ),
  )
  father.spouseIds = ['amelie']
  mother.spouseIds = ['james']
  root.fatherId = 'james'
  root.motherId = 'amelie'

  const grandparents: { id: string; given: string; surname: string; sex: Sex; year: number; place: string; bio: string }[] = [
    {
      id: 'thomas',
      given: 'Thomas',
      surname: 'Hartwell',
      sex: 'M',
      year: 1938,
      place: 'chicago',
      bio: 'Thomas Hartwell worked the rail yards west of Chicago and could recite the Hartwell farms back to Yorkshire without opening a book.',
    },
    {
      id: 'helen',
      given: 'Helen',
      surname: 'Voss',
      sex: 'F',
      year: 1940,
      place: 'milwaukee',
      bio: 'Helen Voss kept a bakery ledger in Milwaukee and annotated it with births, storms, and the price of rye.',
    },
    {
      id: 'henri',
      given: 'Henri',
      surname: 'Moreau',
      sex: 'M',
      year: 1936,
      place: 'montreal',
      bio: 'Henri Moreau set type for a French-language weekly and translated parish extracts for cousins who had lost the language.',
    },
    {
      id: 'ruth',
      given: 'Ruth',
      surname: 'Alden',
      sex: 'F',
      year: 1939,
      place: 'boston',
      bio: 'Ruth Alden catalogued church silver and family papers for a Boston historical society, and insisted every story keep its source.',
    },
  ]

  for (const gp of grandparents) {
    add(makePerson(gp.id, gp.given, gp.surname, gp.sex, gp.year, gp.place, gp.bio))
  }
  byId.get('thomas')!.spouseIds = ['helen']
  byId.get('helen')!.spouseIds = ['thomas']
  byId.get('henri')!.spouseIds = ['ruth']
  byId.get('ruth')!.spouseIds = ['henri']
  father.fatherId = 'thomas'
  father.motherId = 'helen'
  mother.fatherId = 'henri'
  mother.motherId = 'ruth'

  const branchOfGrandparent: Record<string, Exclude<BranchId, 'root'>> = {
    thomas: 'paternalA',
    helen: 'paternalB',
    henri: 'maternalA',
    ruth: 'maternalB',
  }

  const expand = (
    childId: string,
    generation: number,
    maxGeneration: number,
    branch: Exclude<BranchId, 'root'>,
    forceBoth: boolean,
  ) => {
    if (generation >= maxGeneration) return
    const child = byId.get(childId)
    if (!child) return
    const birthYear = yearForGeneration(generation + 1)
    const places = BRANCH_PLACES[branch]
    const surname = pick(SURNAMES[branch], generation + childId.length)

    const makeParent = (sex: Sex, slot: 'f' | 'm') => {
      const id = `${childId}-${slot}${generation + 1}`
      if (byId.has(id)) return id
      const given = sex === 'M' ? pick(GIVEN_M, hashId(id) + generation) : pick(GIVEN_F, hashId(id) + generation * 3)
      const place = pick(places, hashId(id) + generation + (sex === 'M' ? 0 : 2))
      const person = makePerson(
        id,
        given,
        surname,
        sex,
        birthYear - (sex === 'F' ? 2 : 0),
        place,
        `${given} ${surname} appears in the ${branchLabel(branch)} papers of the ${Math.floor(birthYear / 100) + 1}th century, named in deeds, parish books, or household lists that survive in fragments.`,
      )
      add(person)
      return id
    }

    const fatherId = makeParent('M', 'f')
    const motherNeeded = forceBoth || generation < 6 || (generation + childId.length) % 4 === 0
    const motherId = motherNeeded ? makeParent('F', 'm') : undefined
    child.fatherId = fatherId
    if (motherId) child.motherId = motherId
    const fatherPerson = byId.get(fatherId)!
    if (motherId) {
      fatherPerson.spouseIds = [motherId]
      byId.get(motherId)!.spouseIds = [fatherId]
    }

    const continueFather = generation < 6 || (generation + childId.length) % 3 !== 0
    const continueMother = Boolean(motherId) && (generation < 6 || (generation + childId.length) % 2 === 0)
    if (continueFather) expand(fatherId, generation + 1, maxGeneration, branch, generation < 5)
    if (continueMother && motherId) {
      expand(
        motherId,
        generation + 1,
        Math.min(maxGeneration, generation < 6 ? maxGeneration : generation + 4),
        branch,
        generation < 4,
      )
    }
  }

  expand('thomas', 2, 8, 'paternalA', true)
  expand('helen', 2, 12, 'paternalB', true)
  expand('henri', 2, 13, 'maternalA', true)
  expand('ruth', 2, 11, 'maternalB', true)

  // Pedigree collapse: Thomas's parents are first cousins, both grandchildren of Nathaniel Hartwell.
  const nathaniel = add(
    makePerson(
      'nathaniel',
      'Nathaniel',
      'Hartwell',
      'M',
      1812,
      'hartford',
      'Nathaniel Hartwell kept a Connecticut River warehouse and left two sons whose children later married, folding two Hartwell lines back into one household.',
    ),
  )
  const prudence = add(
    makePerson(
      'prudence',
      'Prudence',
      'Calder',
      'F',
      1816,
      'hartford',
      'Prudence Calder married Nathaniel Hartwell in Hartford and kept the warehouse accounts in a compact, slanted hand.',
    ),
  )
  nathaniel.spouseIds = ['prudence']
  prudence.spouseIds = ['nathaniel']

  const silas = add(
    makePerson(
      'silas',
      'Silas',
      'Hartwell',
      'M',
      1840,
      'hartford',
      'Silas Hartwell inherited the Hartford warehouse and married within the river towns.',
    ),
  )
  const jonah = add(
    makePerson(
      'jonah',
      'Jonah',
      'Hartwell',
      'M',
      1843,
      'albany',
      'Jonah Hartwell moved the family trade upriver to Albany and kept a second set of books.',
    ),
  )
  silas.fatherId = 'nathaniel'
  silas.motherId = 'prudence'
  jonah.fatherId = 'nathaniel'
  jonah.motherId = 'prudence'

  const edward = add(
    makePerson(
      'edward',
      'Edward',
      'Hartwell',
      'M',
      1868,
      'albany',
      'Edward Hartwell married his cousin Anne, reuniting the Hartford and Albany houses.',
    ),
  )
  const anne = add(
    makePerson(
      'anne-hartwell',
      'Anne',
      'Hartwell',
      'F',
      1870,
      'hartford',
      'Anne Hartwell kept the cousin-marriage correspondence that proves two pedigree paths back to Nathaniel.',
    ),
  )
  edward.fatherId = 'silas'
  anne.fatherId = 'jonah'
  edward.spouseIds = ['anne-hartwell']
  anne.spouseIds = ['edward']

  const thomasPerson = byId.get('thomas')!
  // Insert a generation between Thomas (1938) and Edward (1868)
  const robert = add(
    makePerson(
      'robert-hartwell',
      'Robert',
      'Hartwell',
      'M',
      1904,
      'chicago',
      'Robert Hartwell left Albany for Chicago with the railroad and carried the cousin-marriage Bible west.',
    ),
  )
  const louise = add(
    makePerson(
      'louise-hartwell',
      'Louise',
      'Phelps',
      'F',
      1908,
      'chicago',
      'Louise Phelps married Robert Hartwell in Chicago and labeled every photograph on the reverse.',
    ),
  )
  robert.fatherId = 'edward'
  robert.motherId = 'anne-hartwell'
  robert.spouseIds = ['louise-hartwell']
  louise.spouseIds = ['robert-hartwell']
  thomasPerson.fatherId = 'robert-hartwell'
  thomasPerson.motherId = 'louise-hartwell'

  // Continue Nathaniel's line back so both collapse paths share deep ancestry.
  expand('nathaniel', 6, 19, 'paternalA', true)

  void branchOfGrandparent

  const artifacts = buildArtifacts()
  for (const artifact of artifacts) {
    for (const personId of artifact.personIds) {
      const person = byId.get(personId)
      if (person && !person.artifactIds.includes(artifact.id)) person.artifactIds.push(artifact.id)
    }
  }

  const events = buildEvents()
  const chapters = buildChapters()

  return {
    id: 'hartwell-archive',
    title: 'The Hartwell Archive',
    subtitle: 'A sample family spanning Yorkshire, Normandy, the Low Countries, and North America, 1540s–2020s.',
    rootPersonId: 'clara',
    people,
    places: DEMO_PLACES,
    artifacts,
    events,
    chapters,
  }
}

function branchLabel(branch: Exclude<BranchId, 'root'>): string {
  switch (branch) {
    case 'paternalA':
      return 'Hartwell'
    case 'paternalB':
      return 'Voss'
    case 'maternalA':
      return 'Moreau'
    case 'maternalB':
      return 'Alden'
  }
}

function parsed(
  originalLang: string,
  original: string,
  english: string,
  french: string,
  chinese: string,
) {
  return { originalLang, original, english, french, chinese }
}

function buildArtifacts(): Artifact[] {
  const items: Omit<Artifact, 'visual'>[] = [
    {
      id: 'a01',
      title: 'Hartwell parish baptism, York',
      category: 'parish',
      date: '1548-03-12',
      placeId: 'york',
      description: 'A York parish entry naming William Hartwell, son of Thomas, baptized in the spring of 1548.',
      personIds: ['clara'],
      parsedText: parsed(
        'en',
        'xij March 1548. William son of Thomas Hartwell of this parish, baptised.',
        '12 March 1548. William, son of Thomas Hartwell of this parish, baptized.',
        '12 mars 1548. William, fils de Thomas Hartwell de cette paroisse, baptisé.',
        '1548年3月12日。本堂区托马斯·哈特韦尔之子威廉受洗。',
      ),
    },
    {
      id: 'a02',
      title: 'Moreau embarkation note, La Rochelle',
      category: 'letter',
      date: '1682-06-04',
      placeId: 'la-rochelle',
      description: 'A merchant’s note listing Huguenot passengers waiting on a fair wind for the Atlantic crossing.',
      personIds: ['henri', 'amelie'],
      parsedText: parsed(
        'fr',
        'Le 4 juin 1682. Moreau, sa femme et deux enfants, pour Québec, attendant le vent.',
        '4 June 1682. Moreau, his wife and two children, for Québec, waiting on the wind.',
        '4 juin 1682. Moreau, sa femme et deux enfants, pour Québec, attendant le vent.',
        '1682年6月4日。莫罗及其妻子与两名子女，候风前往魁北克。',
      ),
    },
    {
      id: 'a03',
      title: 'Voss warehouse ledger, Amsterdam',
      category: 'ledger',
      date: '1711',
      placeId: 'amsterdam',
      description: 'A page of rye, sailcloth, and credit extended to Voss cousins in Leiden.',
      personIds: ['helen'],
      parsedText: parsed(
        'nl',
        'Anno 1711. Rogge, 12 last. Aan Dekker te Leiden, op krediet tot Pasen.',
        'Year 1711. Rye, 12 lasts. To Dekker in Leiden, on credit until Easter.',
        'Année 1711. Seigle, 12 lasts. À Dekker à Leiden, à crédit jusqu’à Pâques.',
        '1711年。黑麦十二拉斯特。贷予莱顿的德克尔，复活节前清偿。',
      ),
    },
    {
      id: 'a04',
      title: 'Alden house lot, Plymouth',
      category: 'map',
      date: '1638',
      placeId: 'plymouth',
      description: 'A sketched lot plan showing the Alden house, a garden, and the path to the meeting house.',
      personIds: ['ruth'],
      parsedText: parsed(
        'en',
        'Alden lot, two acres and a cow path, bounded east by the meeting-house lane.',
        'Alden lot, two acres and a cow path, bounded east by the meeting-house lane.',
        'Lot Alden, deux acres et un sentier, borné à l’est par le chemin de la maison de réunion.',
        '奥尔登宅地，两英亩并有牛道，东界为聚会所小路。',
      ),
    },
    {
      id: 'a05',
      title: 'Québec arrival of the Moreau family',
      category: 'certificate',
      date: '1682-09-19',
      placeId: 'quebec',
      description: 'A colonial receipt for tools and a winter allotment issued after the Moreau landing.',
      personIds: ['henri'],
      parsedText: parsed(
        'fr',
        'Reçu de Moreau, arrivé le 19 septembre, une hache, deux marmites, et le droit de coupe.',
        'Received from Moreau, arrived 19 September: an axe, two pots, and cutting rights.',
        'Reçu de Moreau, arrivé le 19 septembre, une hache, deux marmites, et le droit de coupe.',
        '莫罗于9月19日抵达，领取斧一把、锅两口及采伐权。',
      ),
    },
    {
      id: 'a06',
      title: 'Hartwell deed, Hartford',
      category: 'will',
      date: '1818-11-02',
      placeId: 'hartford',
      description: 'Nathaniel Hartwell’s warehouse deed, witnessed by two river merchants.',
      personIds: ['nathaniel', 'prudence'],
      parsedText: parsed(
        'en',
        'Know all men that Nathaniel Hartwell holds the brick warehouse on the landing, with the crane and the loft.',
        'Know all men that Nathaniel Hartwell holds the brick warehouse on the landing, with the crane and the loft.',
        'Sachez tous que Nathaniel Hartwell tient l’entrepôt de brique sur le quai, avec la grue et le grenier.',
        '兹证明纳撒尼尔·哈特韦尔持有码头砖砌仓库，连同起重机与阁楼。',
      ),
    },
    {
      id: 'a07',
      title: 'Cousin marriage bond, Hartford',
      category: 'certificate',
      date: '1892-05-14',
      placeId: 'hartford',
      description: 'The marriage bond of Edward Hartwell and Anne Hartwell, first cousins, which creates two pedigree paths.',
      personIds: ['edward', 'anne-hartwell', 'clara'],
      parsedText: parsed(
        'en',
        'Edward Hartwell of Albany and Anne Hartwell of Hartford, married 14 May 1892, with consent of both houses.',
        'Edward Hartwell of Albany and Anne Hartwell of Hartford, married 14 May 1892, with consent of both houses.',
        'Edward Hartwell d’Albany et Anne Hartwell de Hartford, mariés le 14 mai 1892, avec le consentement des deux maisons.',
        '奥尔巴尼的爱德华·哈特韦尔与哈特福德的安妮·哈特韦尔于1892年5月14日结婚，两房均表同意。',
      ),
    },
    {
      id: 'a08',
      title: 'Letter from Rouen to Montréal',
      category: 'letter',
      date: '1764-01-22',
      placeId: 'rouen',
      description: 'A cousin in Rouen writes after the war, asking whether the Moreau farm still stands above the river.',
      personIds: ['amelie', 'henri'],
      parsedText: parsed(
        'fr',
        'Dites-moi si la terre au-dessus du fleuve est encore à nous, et si les pommiers ont passé l’hiver.',
        'Tell me whether the land above the river is still ours, and whether the apple trees survived the winter.',
        'Dites-moi si la terre au-dessus du fleuve est encore à nous, et si les pommiers ont passé l’hiver.',
        '请告诉我河上的土地是否仍属于我们，苹果树是否熬过了冬天。',
      ),
    },
    {
      id: 'a09',
      title: 'Massachusetts census extract, 1850',
      category: 'census',
      date: '1850',
      placeId: 'boston',
      description: 'An Alden household listed with occupations, birthplaces, and a note that two children were in school.',
      personIds: ['ruth'],
      parsedText: parsed(
        'en',
        'Alden, Ruth not yet born; household of Charles Alden, printer, Massachusetts; children in school: 2.',
        'Household of Charles Alden, printer, Massachusetts; two children marked as attending school.',
        'Maison de Charles Alden, imprimeur, Massachusetts ; deux enfants notés comme écoliers.',
        '马萨诸塞印刷商查尔斯·奥尔登户；两名子女在学。',
      ),
    },
    {
      id: 'a10',
      title: 'Philadelphia naturalization of a Voss son',
      category: 'certificate',
      date: '1796-10-03',
      placeId: 'philadelphia',
      description: 'A court copy recording a Voss arrival from Hamburg and the oath taken in Philadelphia.',
      personIds: ['helen'],
      parsedText: parsed(
        'en',
        'Johann Voss, late of Hamburg, appeared and renounced all foreign allegiance, 3 October 1796.',
        'Johann Voss, late of Hamburg, appeared and renounced all foreign allegiance, 3 October 1796.',
        'Johann Voss, naguère de Hambourg, a comparu et renoncé à toute allégeance étrangère, le 3 octobre 1796.',
        '来自汉堡的约翰·福斯于1796年10月3日出庭，宣誓放弃外国效忠。',
      ),
    },
    {
      id: 'a11',
      title: 'Salem meeting-house seating plan',
      category: 'map',
      date: '1704',
      placeId: 'salem',
      description: 'A seating plan marking the Alden pew and the neighboring Phelps bench.',
      personIds: ['ruth'],
      parsedText: parsed(
        'en',
        'Alden pew, north side, third from the door. Phelps bench adjoining.',
        'Alden pew, north side, third from the door. Phelps bench adjoining.',
        'Banc Alden, côté nord, troisième depuis la porte. Banc Phelps attenant.',
        '奥尔登座位，北侧，自门起第三排。旁为菲尔普斯长凳。',
      ),
    },
    {
      id: 'a12',
      title: 'Chicago rail pass, Robert Hartwell',
      category: 'photograph',
      date: '1926',
      placeId: 'chicago',
      description: 'A works photograph and pass identifying Robert Hartwell as a draftsman in the Chicago shops.',
      personIds: ['robert-hartwell', 'thomas'],
      parsedText: parsed(
        'en',
        'R. Hartwell, draftsman, Chicago shops. Pass valid 1926.',
        'R. Hartwell, draftsman, Chicago shops. Pass valid 1926.',
        'R. Hartwell, dessinateur, ateliers de Chicago. Laissez-passer valable en 1926.',
        'R·哈特韦尔，芝加哥车间绘图员。通行证有效期1926年。',
      ),
    },
    {
      id: 'a13',
      title: 'Milwaukee bakery account, Helen Voss',
      category: 'ledger',
      date: '1962',
      placeId: 'milwaukee',
      description: 'Helen Voss recorded rye prices beside the birth of her son James.',
      personIds: ['helen', 'james'],
      parsedText: parsed(
        'en',
        'Rye 11 cents. James born before dawn. Sold out of bread by nine.',
        'Rye 11 cents. James born before dawn. Sold out of bread by nine.',
        'Seigle à 11 cents. James né avant l’aube. Plus de pain à neuf heures.',
        '黑麦十一美分。詹姆斯黎明前出生。九点前面包售罄。',
      ),
    },
    {
      id: 'a14',
      title: 'Montréal weekly, Moreau wedding notice',
      category: 'newspaper',
      date: '1965-08-21',
      placeId: 'montreal',
      description: 'A short French notice of Amélie’s parents’ anniversary gathering, with both family names.',
      personIds: ['henri', 'ruth', 'amelie'],
      parsedText: parsed(
        'fr',
        'M. et Mme Henri Moreau recevront à l’occasion de leur anniversaire, rue Saint-Denis.',
        'Mr. and Mrs. Henri Moreau will receive on the occasion of their anniversary, Saint-Denis Street.',
        'M. et Mme Henri Moreau recevront à l’occasion de leur anniversaire, rue Saint-Denis.',
        '亨利·莫罗夫妇将于圣德尼街举行结婚纪念接待。',
      ),
    },
    {
      id: 'a15',
      title: 'Will of William Hartwell, Norwich',
      category: 'will',
      date: '1599-02-11',
      placeId: 'norwich',
      description: 'A late-Tudor will leaving tools, a Bible, and a Norwich tenement to three children.',
      personIds: ['clara'],
      parsedText: parsed(
        'en',
        'I give to my son Thomas my joiner’s tools, and to my daughter Alice the Bible with the brass clasps.',
        'I give to my son Thomas my joiner’s tools, and to my daughter Alice the Bible with the brass clasps.',
        'Je donne à mon fils Thomas mes outils de menuisier, et à ma fille Alice la Bible aux fermoirs de laiton.',
        '我将细木工具留给儿子托马斯，将带黄铜扣的圣经留给女儿爱丽丝。',
      ),
    },
    {
      id: 'a16',
      title: 'Dieppe tide table and sailing note',
      category: 'map',
      date: '1679',
      placeId: 'dieppe',
      description: 'A coastal note used by Norman families arranging passage toward Canada.',
      personIds: ['henri'],
      parsedText: parsed(
        'fr',
        'Marée haute à Dieppe, partir avant le jusant. Cap pour le large, puis nord-ouest.',
        'High tide at Dieppe; leave before the ebb. Head for open water, then northwest.',
        'Marée haute à Dieppe, partir avant le jusant. Cap pour le large, puis nord-ouest.',
        '迪耶普高潮时出发，须在退潮前离岸。先向外海，再向西北。',
      ),
    },
    {
      id: 'a17',
      title: 'Lancaster farm inventory',
      category: 'census',
      date: '1788',
      placeId: 'lancaster',
      description: 'A Pennsylvania German-adjacent inventory listing Voss livestock and a shared cider press.',
      personIds: ['helen'],
      parsedText: parsed(
        'en',
        'Two horses, five cows, a cider press held in common with Brenner.',
        'Two horses, five cows, a cider press held in common with Brenner.',
        'Deux chevaux, cinq vaches, un pressoir à cidre en commun avec Brenner.',
        '马两匹、牛五头，与布伦纳共有苹果榨汁机一台。',
      ),
    },
    {
      id: 'a18',
      title: 'Albany river invoice',
      category: 'ledger',
      date: '1871-04-09',
      placeId: 'albany',
      description: 'Jonah Hartwell’s invoice for flour and barrel staves, copied into the family ledger.',
      personIds: ['jonah', 'edward'],
      parsedText: parsed(
        'en',
        '40 barrels flour, 200 staves, charged to the Hartford house, April 1871.',
        '40 barrels flour, 200 staves, charged to the Hartford house, April 1871.',
        '40 barils de farine, 200 douves, portés au compte de la maison de Hartford, avril 1871.',
        '面粉四十桶、桶板二百根，记入哈特福德商号，1871年4月。',
      ),
    },
    {
      id: 'a19',
      title: 'Boston paper conservation note',
      category: 'letter',
      date: '2019-11-03',
      placeId: 'boston',
      description: 'Clara’s lab note describing the cedar-chest letters and the decision to build a public archive.',
      personIds: ['clara'],
      parsedText: parsed(
        'en',
        'Iron-gall ink, light tide stain. Recommend humidification, then a public finding aid for the family.',
        'Iron-gall ink, light tide stain. Recommend humidification, then a public finding aid for the family.',
        'Encre ferro-gallique, légère tache de marée. Humidification recommandée, puis un instrument de recherche familial.',
        '铁胆墨水，轻微潮渍。建议先加湿处理，再为家族编制公开检索目录。',
      ),
    },
    {
      id: 'a20',
      title: 'Leiden student lodging receipt',
      category: 'certificate',
      date: '1644',
      placeId: 'leiden',
      description: 'A Voss cousin paid for winter lodging near the university, recorded in a cramped receipt.',
      personIds: ['helen'],
      parsedText: parsed(
        'nl',
        'Ontvangen van Voss voor kost en vuur, winter 1644.',
        'Received from Voss for board and fire, winter 1644.',
        'Reçu de Voss pour le gîte et le feu, hiver 1644.',
        '收福斯膳宿与取暖费，1644年冬。',
      ),
    },
    {
      id: 'a21',
      title: 'Halifax arrival of an Alden widow',
      category: 'newspaper',
      date: '1776-07-02',
      placeId: 'halifax',
      description: 'A shipping column noting an Alden widow and two children landed from Boston.',
      personIds: ['ruth'],
      parsedText: parsed(
        'en',
        'Arrived: Widow Alden and two children, from Boston, in the schooner Hope.',
        'Arrived: Widow Alden and two children, from Boston, in the schooner Hope.',
        'Arrivée : la veuve Alden et deux enfants, de Boston, sur la goélette Hope.',
        '抵达：奥尔登遗孀携两名子女，自波士顿乘希望号双桅船到达。',
      ),
    },
    {
      id: 'a22',
      title: 'York apprentice indenture',
      category: 'will',
      date: '1572-09-29',
      placeId: 'york',
      description: 'A Hartwell son bound to a York joiner for seven years, signed with a mark.',
      personIds: ['clara'],
      parsedText: parsed(
        'en',
        'Thomas Hartwell, aged 14, bound to Mark Calder, joiner, for seven years from Michaelmas.',
        'Thomas Hartwell, aged 14, bound to Mark Calder, joiner, for seven years from Michaelmas.',
        'Thomas Hartwell, 14 ans, lié à Mark Calder, menuisier, pour sept ans à compter de la Saint-Michel.',
        '托马斯·哈特韦尔，十四岁，自米迦勒节起师从细木工马克·考尔德七年。',
      ),
    },
    {
      id: 'a23',
      title: 'St. Paul winter letter',
      category: 'letter',
      date: '1918-01-16',
      placeId: 'stpaul',
      description: 'Louise Hartwell writes from a wartime winter, asking for news of the Albany house.',
      personIds: ['louise-hartwell', 'robert-hartwell'],
      parsedText: parsed(
        'en',
        'The coal is dear and the river is shut. Tell Edward the Bible came through dry.',
        'The coal is dear and the river is shut. Tell Edward the Bible came through dry.',
        'Le charbon est cher et le fleuve est pris. Dites à Edward que la Bible est arrivée au sec.',
        '煤价昂贵，河面封冻。请告诉爱德华，圣经干燥送达。',
      ),
    },
    {
      id: 'a24',
      title: 'Family book frontispiece map',
      category: 'map',
      date: '2021',
      placeId: 'boston',
      description: 'Clara’s working map linking York, La Rochelle, Amsterdam, Québec, and Boston in one plate.',
      personIds: ['clara'],
      parsedText: parsed(
        'en',
        'Four lines, one archive: Hartwell, Voss, Moreau, Alden. Drawn for the family book, 2021.',
        'Four lines, one archive: Hartwell, Voss, Moreau, Alden. Drawn for the family book, 2021.',
        'Quatre lignes, une archive : Hartwell, Voss, Moreau, Alden. Dessinée pour le livre de famille, 2021.',
        '四条血脉，一部档案：哈特韦尔、福斯、莫罗、奥尔登。为家族志绘制，2021年。',
      ),
    },
  ]

  const kinds: Artifact['visual']['kind'][] = [
    'parish', 'letter', 'ledger', 'map', 'certificate', 'deed', 'certificate', 'letter',
    'census', 'certificate', 'map', 'portrait', 'ledger', 'newspaper', 'will', 'map',
    'census', 'ledger', 'letter', 'certificate', 'newspaper', 'deed', 'letter', 'map',
  ]

  return items.map((item, index) => ({
    ...item,
    visual: {
      kind: kinds[index],
      seed: index * 17 + 9,
      heading: item.title,
      lines: item.parsedText.original.split(/(?<=\.)\s+/).slice(0, 6),
    },
  }))
}

function buildEvents(): LifeEvent[] {
  return [
    {
      id: 'e01',
      title: 'A Hartwell baptism in York',
      date: '1548-03-12',
      placeId: 'york',
      description: 'The parish clerk wrote William Hartwell into the York book, the earliest surviving ink in this archive.',
      personIds: ['clara'],
      artifactIds: ['a01'],
      kind: 'birth',
      story: true,
      era: 'Tudor England',
    },
    {
      id: 'e02',
      title: 'An apprentice mark at Michaelmas',
      date: '1572-09-29',
      placeId: 'york',
      description: 'A Hartwell boy bound himself to a joiner. The indenture still carries his mark, a small cross beside the seal.',
      personIds: ['clara'],
      artifactIds: ['a22'],
      kind: 'other',
      story: true,
      era: 'Tudor England',
    },
    {
      id: 'e03',
      title: 'Alden lot laid out at Plymouth',
      date: '1638',
      placeId: 'plymouth',
      description: 'Two acres, a cow path, and a door facing the meeting-house lane: the first New England foothold of the Alden line.',
      personIds: ['ruth'],
      artifactIds: ['a04'],
      kind: 'residence',
      story: true,
      era: 'Colonial crossings',
    },
    {
      id: 'e04',
      title: 'Moreau family waits at La Rochelle',
      date: '1682-06-04',
      placeId: 'la-rochelle',
      description: 'A merchant note lists the Moreau household among those waiting on a fair wind for Québec.',
      personIds: ['henri', 'amelie'],
      artifactIds: ['a02'],
      kind: 'migration',
      story: true,
      era: 'Colonial crossings',
    },
    {
      id: 'e05',
      title: 'Landing at Québec',
      date: '1682-09-19',
      placeId: 'quebec',
      description: 'The Moreaus received an axe, two pots, and cutting rights — the practical beginning of a Canadian farm.',
      personIds: ['henri'],
      artifactIds: ['a05'],
      kind: 'migration',
      story: true,
      era: 'Colonial crossings',
    },
    {
      id: 'e06',
      title: 'Voss credit in Amsterdam',
      date: '1711',
      placeId: 'amsterdam',
      description: 'The warehouse ledger shows rye sold on credit to Leiden cousins, a paper trail for the Voss merchants.',
      personIds: ['helen'],
      artifactIds: ['a03'],
      kind: 'other',
      story: false,
      era: 'Atlantic trades',
    },
    {
      id: 'e07',
      title: 'A Rouen letter after the war',
      date: '1764-01-22',
      placeId: 'rouen',
      description: 'A Norman cousin asked whether the river farm and its apple trees had survived the winter and the peace.',
      personIds: ['amelie'],
      artifactIds: ['a08'],
      kind: 'other',
      story: true,
      era: 'Atlantic trades',
    },
    {
      id: 'e08',
      title: 'Widow Alden lands at Halifax',
      date: '1776-07-02',
      placeId: 'halifax',
      description: 'A shipping column records an Alden widow and two children arriving from Boston in the schooner Hope.',
      personIds: ['ruth'],
      artifactIds: ['a21'],
      kind: 'migration',
      story: true,
      era: 'Revolution and republic',
    },
    {
      id: 'e09',
      title: 'Voss oath in Philadelphia',
      date: '1796-10-03',
      placeId: 'philadelphia',
      description: 'A Hamburg arrival took the oath in Philadelphia, fixing the Voss line in Pennsylvania records.',
      personIds: ['helen'],
      artifactIds: ['a10'],
      kind: 'other',
      story: false,
      era: 'Revolution and republic',
    },
    {
      id: 'e10',
      title: 'Hartford warehouse deed',
      date: '1818-11-02',
      placeId: 'hartford',
      description: 'Nathaniel Hartwell took the brick warehouse on the landing, with crane and loft, and began the river trade.',
      personIds: ['nathaniel', 'prudence'],
      artifactIds: ['a06'],
      kind: 'residence',
      story: true,
      era: 'River towns',
    },
    {
      id: 'e11',
      title: 'Flour and staves for Hartford',
      date: '1871-04-09',
      placeId: 'albany',
      description: 'Jonah Hartwell billed the Hartford house for flour and barrel staves, keeping both river towns in one ledger.',
      personIds: ['jonah'],
      artifactIds: ['a18'],
      kind: 'other',
      story: false,
      era: 'River towns',
    },
    {
      id: 'e12',
      title: 'Edward and Anne marry',
      date: '1892-05-14',
      placeId: 'hartford',
      description: 'First cousins Edward and Anne Hartwell married, folding the Albany and Hartford houses into a single pedigree.',
      personIds: ['edward', 'anne-hartwell'],
      artifactIds: ['a07'],
      kind: 'marriage',
      story: true,
      era: 'Industrial crossings',
    },
    {
      id: 'e13',
      title: 'The Bible travels west',
      date: '1918-01-16',
      placeId: 'stpaul',
      description: 'Louise Hartwell wrote that the family Bible had come through a wartime winter dry, on its way toward Chicago.',
      personIds: ['louise-hartwell', 'robert-hartwell'],
      artifactIds: ['a23'],
      kind: 'migration',
      story: true,
      era: 'Industrial crossings',
    },
    {
      id: 'e14',
      title: 'Robert Hartwell in the Chicago shops',
      date: '1926',
      placeId: 'chicago',
      description: 'A works pass names Robert as a draftsman. The railroad, not the river, now carried the Hartwell living.',
      personIds: ['robert-hartwell', 'thomas'],
      artifactIds: ['a12'],
      kind: 'other',
      story: false,
      era: 'Industrial crossings',
    },
    {
      id: 'e15',
      title: 'James born above the bakery',
      date: '1966',
      placeId: 'milwaukee',
      description: 'Helen Voss noted the rye price beside her son’s birth: the household still kept accounts like a shop.',
      personIds: ['helen', 'james'],
      artifactIds: ['a13'],
      kind: 'birth',
      story: true,
      era: 'Living memory',
    },
    {
      id: 'e16',
      title: 'Clara opens the cedar chest',
      date: '2019-11-03',
      placeId: 'boston',
      description: 'In a Boston lab, Clara described iron-gall ink and a tide stain, then began the finding aid that became this archive.',
      personIds: ['clara'],
      artifactIds: ['a19', 'a24'],
      kind: 'other',
      story: true,
      era: 'Living memory',
    },
  ]
}

function buildChapters(): Chapter[] {
  return [
    {
      id: 'c1',
      kicker: 'Hartwell · Chapter 1 · 1548',
      title: 'Ink in the York book',
      paragraphs: [
        'The earliest page in this archive is not a portrait. It is a parish clerk’s line: William, son of Thomas Hartwell, baptized in York in the spring of 1548.¹ The hand is hurried, the ink already brown, and yet the sentence still does the work of a family.',
        'Twenty-four years later a second document binds a Hartwell boy to a York joiner.² Tools, a mark, and seven years of service: the line begins as craft before it becomes migration.',
        'From these two scraps the Hartwell fan opens westward — Norwich, Bristol, then the Atlantic — but the archive keeps returning to the first sentence, because every later claim has to stand on a source.',
      ],
      citations: [
        { n: 1, artifactId: 'a01', note: 'York parish baptism, 12 March 1548.' },
        { n: 2, artifactId: 'a22', note: 'York apprentice indenture, Michaelmas 1572.' },
      ],
      illustrationArtifactId: 'a01',
    },
    {
      id: 'c2',
      kicker: 'Moreau · Chapter 2 · 1682',
      title: 'Waiting on the wind',
      paragraphs: [
        'In June 1682 a La Rochelle merchant wrote that Moreau, his wife, and two children were waiting for a fair wind to Québec.³ The note is commercial, almost impatient. It does not say what they left behind.',
        'By September the family had landed. A colonial receipt lists an axe, two pots, and cutting rights.⁴ Those objects are the true passenger list: what a household needed in order to become a farm.',
        'A later letter from Rouen asks whether the apple trees survived a winter.⁵ The question is ordinary, and that is why it matters. The Moreau line is held together by weather, orchards, and the habit of writing home.',
      ],
      citations: [
        { n: 3, artifactId: 'a02', note: 'La Rochelle embarkation note, 4 June 1682.' },
        { n: 4, artifactId: 'a05', note: 'Québec arrival receipt, 19 September 1682.' },
        { n: 5, artifactId: 'a08', note: 'Letter from Rouen to Montréal, 22 January 1764.' },
      ],
      illustrationArtifactId: 'a02',
      mapPlaceIds: ['la-rochelle', 'quebec', 'montreal', 'rouen'],
    },
    {
      id: 'c3',
      kicker: 'Voss · Chapter 3 · 1711–1796',
      title: 'Credit, rye, and an oath',
      paragraphs: [
        'The Voss papers smell of warehouses. An Amsterdam ledger for 1711 records rye sold on credit to a Leiden cousin.⁶ A later receipt from Leiden itself is only a winter lodging bill, and still it places a Voss near the university fire.⁷',
        'When a Voss son reached Philadelphia in 1796 he took an oath and entered a different paper world: courts, allegiance, and a city directory waiting to be written.⁸',
        'Helen Voss, much later, kept the same habit in Milwaukee, writing the price of rye beside the birth of her son.⁹ The bakery ledger is a modern parish book.',
      ],
      citations: [
        { n: 6, artifactId: 'a03', note: 'Amsterdam warehouse ledger, 1711.' },
        { n: 7, artifactId: 'a20', note: 'Leiden lodging receipt, winter 1644.' },
        { n: 8, artifactId: 'a10', note: 'Philadelphia naturalization, 3 October 1796.' },
        { n: 9, artifactId: 'a13', note: 'Milwaukee bakery account, 1962–1966.' },
      ],
      illustrationArtifactId: 'a03',
    },
    {
      id: 'c4',
      kicker: 'Hartwell · Chapter 4 · 1892',
      title: 'Two paths to Nathaniel',
      paragraphs: [
        'Nathaniel Hartwell’s Hartford warehouse deed is a plain document: brick, crane, loft, witnesses.¹⁰ From that landing the family split into two river houses, Hartford and Albany.',
        'In 1892 Edward Hartwell of Albany married Anne Hartwell of Hartford. They were first cousins.¹¹ The marriage bond is the hinge of this archive: from Clara Hartwell there are two pedigree paths back to Nathaniel, one through each cousin.',
        'Pedigree collapse is not a curiosity for specialists. It changes the shape of the fan chart, the count of ancestors, and the way a family tells itself who belongs to whom. The archive keeps both paths visible.',
      ],
      citations: [
        { n: 10, artifactId: 'a06', note: 'Hartford warehouse deed, 2 November 1818.' },
        { n: 11, artifactId: 'a07', note: 'Cousin marriage bond, 14 May 1892.' },
      ],
      illustrationArtifactId: 'a07',
      mapPlaceIds: ['hartford', 'albany', 'chicago'],
    },
    {
      id: 'c5',
      kicker: 'Alden · Chapter 5 · 1638–1776',
      title: 'A pew, a lot, a schooner',
      paragraphs: [
        'The Alden line is New England in three documents: a Plymouth lot plan, a Salem seating chart, and a Halifax shipping notice.¹² ¹³ ¹⁴ Together they describe settlement, worship, and a wartime departure.',
        'Ruth Alden, centuries later, catalogued church silver and insisted that every family story keep its source. The habit is older than she is. It is already present in the seating plan, which is only a list of who sat where, and therefore who belonged.',
      ],
      citations: [
        { n: 12, artifactId: 'a04', note: 'Plymouth house lot, 1638.' },
        { n: 13, artifactId: 'a11', note: 'Salem seating plan, 1704.' },
        { n: 14, artifactId: 'a21', note: 'Halifax arrival notice, 2 July 1776.' },
      ],
      illustrationArtifactId: 'a04',
    },
    {
      id: 'c6',
      kicker: 'Hartwell · Chapter 6 · 2019',
      title: 'The cedar chest',
      paragraphs: [
        'Clara Hartwell found the Moreau letters in a cedar chest and took them to a Boston lab. Her conservation note is unsentimental: iron-gall ink, a light tide stain, a recommendation to humidify the sheets.¹⁵',
        'Then she did the second, harder thing. She built a finding aid that a family could walk through — tree, documents, years, places, and a book. The map she drew for that book puts York, La Rochelle, Amsterdam, Québec, and Boston on one plate.¹⁶',
        'This sample archive is fictional, composed so that a reader can try the tools. The invitation is the same one that opened the real work: send the documents, keep the sources, and let the family read itself across time and place.',
      ],
      citations: [
        { n: 15, artifactId: 'a19', note: 'Boston conservation note, 3 November 2019.' },
        { n: 16, artifactId: 'a24', note: 'Family book frontispiece map, 2021.' },
      ],
      illustrationArtifactId: 'a24',
      mapPlaceIds: ['york', 'la-rochelle', 'amsterdam', 'quebec', 'boston'],
    },
  ]
}
