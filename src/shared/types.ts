export interface ModEntry {
  /** 스팀 워크숍 아이템 ID (WorkshopItems= 에 들어감) */
  workshopId: string
  /** 모드 ID 목록 (Mods= 에 들어감). 한 워크숍 아이템에 모드가 여러 개일 수 있음 */
  modIds: string[]
  name: string
}

export interface ModPack {
  name: string
  version: number
  mods: ModEntry[]
}

export interface PzPaths {
  /** 사용자 데이터 폴더 (~/Zomboid) */
  userDir: string
  /** 게임 설치 폴더. 못 찾으면 null */
  gameDir: string | null
  /** 워크숍 콘텐츠 폴더. 못 찾으면 null */
  workshopDir: string | null
}

export interface ModStatus extends ModEntry {
  installed: boolean
}

export interface ServerIniResult {
  file: string
  mods: string
  workshopItems: string
}

export interface WorkshopInfo {
  workshopId: string
  /** 스팀 페이지에서 가져온 제목 (실패 시 빈 문자열) */
  name: string
  /** 설치된 모드 폴더의 mod.info 에서 읽은 Mod ID */
  modIds: string[]
  /** false 면 사용자가 직접 Mod ID 를 입력해야 함 */
  modIdsFound: boolean
}

export interface FolderScanResult {
  items: WorkshopInfo[]
  /** 폴더 이름이 숫자가 아니라 워크숍 ID를 알 수 없어 건너뛴 폴더 */
  skipped: string[]
}
