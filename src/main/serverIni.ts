import { existsSync, readdirSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import type { ModPack, ServerIniResult } from '../shared/types'

export function listServerConfigs(userDir: string): string[] {
  const dir = join(userDir, 'Server')
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((f) => f.endsWith('.ini'))
}

/** ini 에서 key=value 한 줄만 교체(없으면 추가). 나머지 설정은 그대로 둔다. */
function setKey(text: string, key: string, value: string): string {
  const line = `${key}=${value}`
  const re = new RegExp(`^${key}=.*$`, 'm')
  if (re.test(text)) return text.replace(re, line)
  return text.replace(/\s*$/, '\n') + line + '\n'
}

export function applyModPackToServer(
  userDir: string,
  iniName: string,
  pack: ModPack
): ServerIniResult {
  if (!/^[\w.-]+\.ini$/.test(iniName)) throw new Error('잘못된 ini 파일 이름')
  const file = join(userDir, 'Server', iniName)
  if (!existsSync(file)) throw new Error(`서버 설정 파일이 없습니다: ${file}`)

  const mods = pack.mods.flatMap((m) => m.modIds).join(';')
  const workshopItems = pack.mods.map((m) => m.workshopId).join(';')

  let text = readFileSync(file, 'utf8')
  text = setKey(text, 'Mods', mods)
  text = setKey(text, 'WorkshopItems', workshopItems)
  writeFileSync(file, text, 'utf8')
  return { file, mods, workshopItems }
}
