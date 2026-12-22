import type { Archive, PedigreePath, Person } from '../types'
import { personName } from '../types'

export function peopleById(archive: Archive): Map<string, Person> {
  return new Map(archive.people.map((person) => [person.id, person]))
}

export function childrenOf(archive: Archive, personId: string): Person[] {
  return archive.people.filter(
    (person) => person.fatherId === personId || person.motherId === personId,
  )
}

export function parentsOf(archive: Archive, person: Person): Person[] {
  const index = peopleById(archive)
  return [person.fatherId, person.motherId]
    .map((id) => (id ? index.get(id) : undefined))
    .filter((item): item is Person => Boolean(item))
}

function parentRole(child: Person, parentId: string): string {
  if (child.fatherId === parentId) return 'father'
  if (child.motherId === parentId) return 'mother'
  return 'parent'
}

/**
 * Enumerate every pedigree path from `rootId` up to `ancestorId`.
 * Pedigree collapse produces more than one path when the same ancestor
 * is reached through different parental lines.
 */
export function findPedigreePaths(
  archive: Archive,
  ancestorId: string,
  rootId: string,
): PedigreePath[] {
  const index = peopleById(archive)
  const root = index.get(rootId)
  const ancestor = index.get(ancestorId)
  if (!root || !ancestor) return []

  if (ancestorId === rootId) {
    return [{ personIds: [rootId], labels: [personName(root)] }]
  }

  const paths: PedigreePath[] = []
  const stack: { id: string; trail: string[] }[] = [{ id: rootId, trail: [rootId] }]

  while (stack.length) {
    const current = stack.pop()
    if (!current) break
    const person = index.get(current.id)
    if (!person) continue

    for (const parentId of [person.fatherId, person.motherId]) {
      if (!parentId || current.trail.includes(parentId)) continue
      const nextTrail = [...current.trail, parentId]
      if (parentId === ancestorId) {
        paths.push({
          personIds: nextTrail,
          labels: nextTrail.map((id) => personName(index.get(id) ?? ancestor)),
        })
      } else {
        stack.push({ id: parentId, trail: nextTrail })
      }
    }
  }

  paths.sort((a, b) => a.personIds.length - b.personIds.length)
  return paths
}

export function relationshipLabel(
  archive: Archive,
  personId: string,
  rootId: string,
): string {
  if (personId === rootId) return 'Root person'
  const paths = findPedigreePaths(archive, personId, rootId)
  if (!paths.length) {
    const person = peopleById(archive).get(personId)
    const root = peopleById(archive).get(rootId)
    if (person && root?.spouseIds.includes(personId)) return 'Spouse of root'
    return 'Related by marriage or record'
  }

  const shortest = paths[0]
  const generations = shortest.personIds.length - 1
  const sex = peopleById(archive).get(personId)?.sex
  const noun =
    generations === 1
      ? sex === 'F'
        ? 'Mother'
        : sex === 'M'
          ? 'Father'
          : 'Parent'
      : generations === 2
        ? sex === 'F'
          ? 'Grandmother'
          : sex === 'M'
            ? 'Grandfather'
            : 'Grandparent'
        : `${ordinal(generations - 2)} great-grand${sex === 'F' ? 'mother' : sex === 'M' ? 'father' : 'parent'}`

  return noun
}

export function pathSummary(archive: Archive, personId: string, rootId: string): string {
  const root = peopleById(archive).get(rootId)
  const rootName = root ? personName(root) : 'root'
  const count = findPedigreePaths(archive, personId, rootId).length
  if (personId === rootId) return 'This is the current root person'
  if (count === 0) return `No direct pedigree path to ${rootName}`
  if (count === 1) return `1 family path to ${rootName}`
  return `${count} family paths to ${rootName}`
}

export function describePath(archive: Archive, path: PedigreePath): string {
  const index = peopleById(archive)
  const parts: string[] = []
  for (let i = 0; i < path.personIds.length - 1; i += 1) {
    const child = index.get(path.personIds[i])
    const parentId = path.personIds[i + 1]
    if (!child) continue
    parts.push(parentRole(child, parentId))
  }
  return parts.join(' → ')
}

export function ancestorDepth(
  archive: Archive,
  rootId: string,
  maxGenerations: number,
): Map<string, { generation: number; slot: number; branch: string }> {
  const index = peopleById(archive)
  const placed = new Map<string, { generation: number; slot: number; branch: string }>()
  const root = index.get(rootId)
  if (!root) return placed

  placed.set(rootId, { generation: 0, slot: 0, branch: 'root' })

  type Node = { id: string; generation: number; slot: number; branch: string }
  const queue: Node[] = [{ id: rootId, generation: 0, slot: 0, branch: 'root' }]

  while (queue.length) {
    const node = queue.shift()
    if (!node || node.generation >= maxGenerations) continue
    const person = index.get(node.id)
    if (!person) continue

    const assign = (parentId: string | undefined, slotOffset: number, branch: string) => {
      if (!parentId || !index.has(parentId)) return
      const generation = node.generation + 1
      const slot = node.slot * 2 + slotOffset
      if (!placed.has(parentId)) {
        placed.set(parentId, { generation, slot, branch })
        queue.push({ id: parentId, generation, slot, branch })
      }
    }

    if (node.generation === 0) {
      assign(person.fatherId, 0, 'paternalA')
      assign(person.motherId, 1, 'maternalA')
    } else if (node.generation === 1) {
      if (node.slot === 0) {
        assign(person.fatherId, 0, 'paternalA')
        assign(person.motherId, 1, 'paternalB')
      } else {
        assign(person.fatherId, 0, 'maternalA')
        assign(person.motherId, 1, 'maternalB')
      }
    } else {
      assign(person.fatherId, 0, node.branch)
      assign(person.motherId, 1, node.branch)
    }
  }

  return placed
}

export function maxKnownGeneration(archive: Archive, rootId: string): number {
  const placed = ancestorDepth(archive, rootId, 32)
  let max = 0
  for (const value of placed.values()) max = Math.max(max, value.generation)
  return max
}

function ordinal(n: number): string {
  const suffixes = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return `${n}${suffixes[(v - 20) % 10] || suffixes[v] || suffixes[0]}`
}
