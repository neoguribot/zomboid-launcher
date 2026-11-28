import { app, clipboard, dialog, ipcMain, shell } from 'electron'
import { existsSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { spawn } from 'child_process'
import type { FolderScanResult, ModPack, ModStatus } from '../shared/types'
import { PZ_APP_ID, detectPaths, isWorkshopInstalled } from './pz'
import { fetchModPack, validateModPack } from './modpack'
import { getWorkshopInfo, scanWorkshopFolder } from './workshopInfo'
import { applyModPackToServer, listServerConfigs } from './serverIni'

interface Settings {
  modPackUrl: string
  serverIni: string
  joinHost: string
  joinPort: string
}

const settingsFile = (): string => join(app.getPath('userData'), 'settings.json')

function loadSettings(): Settings {
  try {
    return { modPackUrl: '', serverIni: '', joinHost: '', joinPort: '16261', ...JSON.parse(readFileSync(settingsFile(), 'utf8')) }
  } catch {
    return { modPackUrl: '', serverIni: '', joinHost: '', joinPort: '16261' }
  }
}

let currentPack: ModPack | null = null

export function registerIpc(): void {
  ipcMain.handle('settings:get', () => loadSettings())
  ipcMain.handle('settings:set', (_e, patch: Partial<Settings>) => {
    const next = { ...loadSettings(), ...patch }
    writeFileSync(settingsFile(), JSON.stringify(next, null, 2))
    return next
  })

  ipcMain.handle('paths:detect', () => detectPaths())

  ipcMain.handle('pack:load', async (_e, url: string) => {
    currentPack = await fetchModPack(url)
    return currentPack
  })

  // 편집한 모드팩을 서버 반영/상태 확인에 쓰도록 현재 팩으로 지정
  ipcMain.handle('pack:use', (_e, data: unknown) => {
    currentPack = validateModPack(data)
    return currentPack
  })

  ipcMain.handle('pack:openFile', async (): Promise<ModPack | null> => {
    const r = await dialog.showOpenDialog({ filters: [{ name: '모드팩 JSON', extensions: ['json'] }], properties: ['openFile'] })
    if (r.canceled) return null
    return validateModPack(JSON.parse(readFileSync(r.filePaths[0], 'utf8')))
  })

  ipcMain.handle('pack:saveFile', async (_e, data: unknown): Promise<string | null> => {
    const pack = validateModPack(data)
    const r = await dialog.showSaveDialog({ defaultPath: 'modpack.json', filters: [{ name: '모드팩 JSON', extensions: ['json'] }] })
    if (r.canceled || !r.filePath) return null
    writeFileSync(r.filePath, JSON.stringify(pack, null, 2), 'utf8')
    return r.filePath
  })

  ipcMain.handle('workshop:scanFolder', async (): Promise<FolderScanResult | null> => {
    const r = await dialog.showOpenDialog({
      title: '워크숍 모드 폴더 선택 (숫자 폴더 또는 108600 폴더)',
      defaultPath: detectPaths().workshopDir ?? undefined,
      properties: ['openDirectory']
    })
    if (r.canceled) return null
    return scanWorkshopFolder(r.filePaths[0])
  })

  ipcMain.handle('workshop:info', (_e, input: string) => getWorkshopInfo(detectPaths(), input))

  ipcMain.handle('pack:status', (): ModStatus[] => {
    if (!currentPack) return []
    const paths = detectPaths()
    return currentPack.mods.map((m) => ({ ...m, installed: isWorkshopInstalled(paths, m.workshopId) }))
  })

  // 스팀 클라이언트에서 해당 워크숍 페이지를 열어 구독하도록 안내
  ipcMain.handle('workshop:open', (_e, id: string) => {
    if (!/^\d+$/.test(id)) throw new Error('잘못된 워크숍 ID')
    return shell.openExternal(`steam://url/CommunityFilePage/${id}`)
  })

  ipcMain.handle('game:launch', () => shell.openExternal(`steam://rungameid/${PZ_APP_ID}`))

  // 실험적: 스팀 실행 인자(+connect/+password)로 서버 직접 접속. 빌드별 동작은 미검증.
  ipcMain.handle('game:join', (_e, host: string, port: string, password: string) => {
    if (!/^[\w.-]+$/.test(host)) throw new Error('잘못된 서버 주소')
    if (!/^\d{1,5}$/.test(port)) throw new Error('잘못된 포트')
    if (/[\s"]/.test(password)) throw new Error('비밀번호에 공백/따옴표는 지원하지 않습니다')
    clipboard.writeText(`${host}:${port}`) // 직접 접속이 안 될 때 게임 내 입력용
    const args = `+connect ${host}:${port}` + (password ? ` +password ${password}` : '')
    return shell.openExternal(`steam://run/${PZ_APP_ID}//${encodeURIComponent(args)}/`)
  })

  ipcMain.handle('server:list', () => listServerConfigs(detectPaths().userDir))

  ipcMain.handle('server:apply', (_e, iniName: string) => {
    if (!currentPack) throw new Error('먼저 모드팩을 불러오세요')
    return applyModPackToServer(detectPaths().userDir, iniName, currentPack)
  })

  ipcMain.handle('server:start', () => {
    const { gameDir } = detectPaths()
    if (!gameDir) throw new Error('게임 설치 폴더를 찾지 못했습니다')
    const bat = join(gameDir, process.platform === 'win32' ? 'StartServer64.bat' : 'start-server.sh')
    if (!existsSync(bat)) throw new Error(`서버 실행 파일이 없습니다: ${bat}`)
    // 별도 콘솔 창에서 서버를 띄운다
    const child =
      process.platform === 'win32'
        ? spawn('cmd.exe', ['/c', 'start', '', bat], { cwd: gameDir, detached: true, stdio: 'ignore' })
        : spawn(bat, { cwd: gameDir, detached: true, stdio: 'ignore' })
    child.unref()
  })
}
