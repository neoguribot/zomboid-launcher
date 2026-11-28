import { existsSync, readdirSync, readFileSync } from 'fs'
import { basename, join } from 'path'
import type { PzPaths, WorkshopInfo } from '../shared/types'

/** URL 또는 숫자 문자열에서 워크숍 ID 추출 */
export function parseWorkshopId(input: string): string {
  const t = input.trim()
  if (/^\d+$/.test(t)) return t
  const m = t.match(/[?&]id=(\d+)/)
  if (m) return m[1]
  throw new Error('워크숍 URL 또는 ID를 인식하지 못했습니다')
}

interface LocalMod {
  id: string
  name: string
}

/** 폴더 안의 mod.info 에서 id=, name= 을 모은다 (B41/B42 폴더 구조 모두 대응) */
function localMods(root: string, depth = 0): LocalMod[] {
  if (depth > 4 || !existsSync(root)) return []
  const found: LocalMod[] = []
  for (const e of readdirSync(root, { withFileTypes: true })) {
    const p = join(root, e.name)
    if (e.isDirectory()) found.push(...localMods(p, depth + 1))
    else if (e.name === 'mod.info') {
      const text = readFileSync(p, 'utf8')
      const id = text.match(/^\s*id\s*=\s*(.+?)\s*$/m)?.[1]
      const name = text.match(/^\s*name\s*=\s*(.+?)\s*$/m)?.[1] ?? ''
      if (id) found.push({ id, name })
    }
  }
  return found
}

const localModIds = (root: string): string[] => localMods(root).map((m) => m.id)

/**
 * 사용자가 고른 폴더를 읽는다.
 * - 폴더 이름이 숫자(워크숍 ID)면 그 폴더 하나
 * - 아니면 그 안의 숫자 이름 하위 폴더들(예: workshop/content/108600 통째로)
 * 숫자 이름이 아닌 폴더는 워크숍 ID를 알 수 없어 건너뛴다.
 */
export function scanWorkshopFolder(dir: string): { items: WorkshopInfo[]; skipped: string[] } {
  const toInfo = (folder: string, id: string): WorkshopInfo => {
    const mods = localMods(folder)
    const ids = [...new Set(mods.map((m) => m.id))]
    return { workshopId: id, name: mods[0]?.name || id, modIds: ids, modIdsFound: ids.length > 0 }
  }
  const dirs = readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory())
  const numeric = dirs.filter((e) => /^\d+$/.test(e.name))
  // 108600 처럼 폴더 이름이 숫자여도, 안에 숫자 폴더가 있으면 워크숍 전체 폴더로 본다
  if (numeric.length === 0) {
    if (/^\d+$/.test(basename(dir))) return { items: [toInfo(dir, basename(dir))], skipped: [] }
    return { items: [], skipped: dirs.map((e) => e.name) }
  }
  return {
    items: numeric.map((e) => toInfo(join(dir, e.name), e.name)),
    skipped: dirs.filter((e) => !/^\d+$/.test(e.name)).map((e) => e.name)
  }
}

function decode(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
}

async function fetchTitle(id: string): Promise<string | null> {
  try {
    const res = await fetch(`https://steamcommunity.com/sharedfiles/filedetails/?id=${id}`, {
      signal: AbortSignal.timeout(8000)
    })
    if (!res.ok) return null
    const html = await res.text()
    const m = html.match(/<meta property="og:title" content="([^"]*)"/)
    return m ? decode(m[1]) : null
  } catch {
    return null
  }
}

export async function getWorkshopInfo(paths: PzPaths, input: string): Promise<WorkshopInfo> {
  const workshopId = parseWorkshopId(input)
  const ids = paths.workshopDir ? [...new Set(localModIds(join(paths.workshopDir, workshopId)))] : []
  const name = (await fetchTitle(workshopId)) ?? ''
  return { workshopId, name, modIds: ids, modIdsFound: ids.length > 0 }
}
