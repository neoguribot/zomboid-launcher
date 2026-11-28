import type { ModPack } from '../shared/types'

export function validateModPack(data: unknown): ModPack {
  const d = data as Partial<ModPack>
  if (!d || typeof d.name !== 'string' || !Array.isArray(d.mods)) {
    throw new Error('모드팩 형식이 올바르지 않습니다')
  }
  const mods = d.mods.map((m) => {
    if (!m || !/^\d+$/.test(String(m.workshopId)) || !Array.isArray(m.modIds)) {
      throw new Error(`잘못된 모드 항목: ${JSON.stringify(m)}`)
    }
    return {
      workshopId: String(m.workshopId),
      modIds: m.modIds.map(String),
      name: String(m.name ?? m.workshopId)
    }
  })
  return { name: d.name, version: Number(d.version ?? 1), mods }
}

/** 친구들에게 공유할 모드팩 JSON(URL)을 내려받는다 */
export async function fetchModPack(url: string): Promise<ModPack> {
  if (!/^https:\/\//.test(url)) throw new Error('https URL만 지원합니다')
  const res = await fetch(url)
  if (!res.ok) throw new Error(`모드팩 다운로드 실패: HTTP ${res.status}`)
  return validateModPack(await res.json())
}
