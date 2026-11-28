import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

const invoke = (ch: string, ...args: unknown[]): Promise<any> => ipcRenderer.invoke(ch, ...args)

const api = {
  getSettings: () => invoke('settings:get'),
  setSettings: (patch: object) => invoke('settings:set', patch),
  detectPaths: () => invoke('paths:detect'),
  loadPack: (url: string) => invoke('pack:load', url),
  usePack: (p: object) => invoke('pack:use', p),
  openPackFile: () => invoke('pack:openFile'),
  savePackFile: (p: object) => invoke('pack:saveFile', p),
  scanFolder: () => invoke('workshop:scanFolder'),
  workshopInfo: (input: string) => invoke('workshop:info', input),
  packStatus: () => invoke('pack:status'),
  openWorkshop: (id: string) => invoke('workshop:open', id),
  launchGame: () => invoke('game:launch'),
  joinServer: (h: string, p: string, pw: string) => invoke('game:join', h, p, pw),
  listServers: () => invoke('server:list'),
  applyToServer: (ini: string) => invoke('server:apply', ini),
  startServer: () => invoke('server:start')
}

export type Api = typeof api

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
