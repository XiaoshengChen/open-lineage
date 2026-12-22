import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const DEFAULT_ARCHIVE = resolve(ROOT, 'public/data/my-family.json')
export const PUBLIC_DIR = resolve(ROOT, 'public')

export function resolveFromRoot(path: string): string {
  return resolve(ROOT, path)
}

export function fileExists(path: string): boolean {
  return existsSync(path)
}

export function readFlag(args: string[], flag: string): boolean {
  return args.includes(flag)
}

export function positionalArgs(args: string[]): string[] {
  return args.filter((arg) => !arg.startsWith('-'))
}
