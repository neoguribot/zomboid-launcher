import { ElectronAPI } from '@electron-toolkit/preload'
import type { ModPack, ModStatus, PzPaths, ServerIniResult, WorkshopInfo, FolderScanResult } from '../shared/types'

interface Settings {
  modPackUrl: string
  serverIni: string
  joinHost: string
  joinPort: string
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      getSettings(): Promise<Settings>
      setSettings(patch: Partial<Settings>): Promise<Settings>
      detectPaths(): Promise<PzPaths>
      loadPack(url: string): Promise<ModPack>
      usePack(p: ModPack): Promise<ModPack>
      openPackFile(): Promise<ModPack | null>
      savePackFile(p: ModPack): Promise<string | null>
      scanFolder(): Promise<FolderScanResult | null>
      workshopInfo(input: string): Promise<WorkshopInfo>
      packStatus(): Promise<ModStatus[]>
      openWorkshop(id: string): Promise<void>
      launchGame(): Promise<void>
      joinServer(host: string, port: string, password: string): Promise<void>
      listServers(): Promise<string[]>
      applyToServer(ini: string): Promise<ServerIniResult>
      startServer(): Promise<void>
    }
  }
}
