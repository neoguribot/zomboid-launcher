import { existsSync, readFileSync } from 'fs'
import { homedir } from 'os'
import { join } from 'path'
import type { PzPaths } from '../shared/types'

export const PZ_APP_ID = '108600'

/** Steam 라이브러리 폴더 후보를 libraryfolders.vdf 에서 읽는다 */
function steamLibraries(): string[] {
  const roots: string[] = []
  if (process.platform === 'win32') {
    roots.push('C:\\Program Files (x86)\\Steam', 'C:\\Program Files\\Steam')
  } else if (process.platform === 'darwin') {
    roots.push(join(homedir(), 'Library/Application Support/Steam'))
  } else {
    roots.push(join(homedir(), '.steam/steam'), join(homedir(), '.local/share/Steam'))
  }
  const libs = new Set<string>()
  for (const root of roots) {
    if (!existsSync(root)) continue
    libs.add(root)
    const vdf = join(root, 'steamapps', 'libraryfolders.vdf')
    if (!existsSync(vdf)) continue
    for (const m of readFileSync(vdf, 'utf8').matchAll(/"path"\s+"([^"]+)"/g)) {
      libs.add(m[1].replace(/\\\\/g, '\\'))
    }
  }
  return [...libs]
}

export function detectPaths(): PzPaths {
  const userDir = join(homedir(), 'Zomboid')
  let gameDir: string | null = null
  let workshopDir: string | null = null
  for (const lib of steamLibraries()) {
    const game = join(lib, 'steamapps', 'common', 'ProjectZomboid')
    const ws = join(lib, 'steamapps', 'workshop', 'content', PZ_APP_ID)
    if (!gameDir && existsSync(game)) gameDir = game
    if (!workshopDir && existsSync(ws)) workshopDir = ws
  }
  return { userDir, gameDir, workshopDir }
}

export function isWorkshopInstalled(paths: PzPaths, workshopId: string): boolean {
  return !!paths.workshopDir && existsSync(join(paths.workshopDir, workshopId))
}
