import { existsSync, readdirSync, readFileSync } from 'fs'
import { join } from 'path'
import type { PzPaths, WorkshopInfo } from '../shared/types'

/** URL 또는 숫자 문자열에서 워크숍 ID 추출 */
export function parseWorkshopId(input: string): string {
  const t = input.trim()
  if (/^\d+$/.test(t)) return t
  const m = t.match(/[?&]id=(\d+)/)
  if (m) return m[1]
  throw new Error('워크숍 URL 또는 ID를 인식하지 못했습니다')
}

/** 설치된 워크숍 폴더에서 mod.info 의 id= 값을 모은다 (B41/B42 폴더 구조 모두 대응) */
function localModIds(root: string, depth = 0): string[] {
  if (depth > 4 || !existsSync(root)) return []
  const ids: string[] = []
  for (const e of readdirSync(root, { withFileTypes: true })) {
    const p = join(root, e.name)
    if (e.isDirectory()) ids.push(...localModIds(p, depth + 1))
    else if (e.name === 'mod.info') {
      const m = readFileSync(p, 'utf8').match(/^\s*id\s*=\s*(.+?)\s*$/m)
      if (m) ids.push(m[1])
    }
  }
  return ids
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
