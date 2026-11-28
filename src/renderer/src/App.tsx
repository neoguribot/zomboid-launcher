import { useCallback, useEffect, useState } from 'react'
import PackEditor from './components/PackEditor'
import type { ModPack, ModStatus, PzPaths } from '../../shared/types'

function App(): React.JSX.Element {
  const [url, setUrl] = useState('')
  const [pack, setPack] = useState<ModPack | null>(null)
  const [mods, setMods] = useState<ModStatus[]>([])
  const [paths, setPaths] = useState<PzPaths | null>(null)
  const [servers, setServers] = useState<string[]>([])
  const [ini, setIni] = useState('')
  const [msg, setMsg] = useState('')
  const [host, setHost] = useState('')
  const [port, setPort] = useState('16261')
  const [pw, setPw] = useState('')
  const [editing, setEditing] = useState(false)

  const run = async (fn: () => Promise<unknown>): Promise<void> => {
    try {
      await fn()
    } catch (e) {
      setMsg(String((e as Error).message ?? e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''))
    }
  }

  const refresh = useCallback(() => window.api.packStatus().then(setMods), [])

  useEffect(() => {
    run(async () => {
      const s = await window.api.getSettings()
      setUrl(s.modPackUrl)
      setIni(s.serverIni)
      setHost(s.joinHost)
      setPort(s.joinPort)
      setPaths(await window.api.detectPaths())
      setServers(await window.api.listServers())
    })
  }, [])

  const loadPack = (): Promise<void> =>
    run(async () => {
      await window.api.setSettings({ modPackUrl: url })
      setPack(await window.api.loadPack(url))
      await refresh()
      setMsg('모드팩을 불러왔습니다')
    })

  const missing = mods.filter((m) => !m.installed)

  return (
    <div className="app">
      <h1>좀보이드 모드 런처</h1>

      <section>
        <h2>1. 모드팩</h2>
        <div className="row">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="모드팩 JSON 주소 (https://...)"
          />
          <button onClick={loadPack}>불러오기</button>
        </div>
        {pack && (
          <>
            <p>
              <b>{pack.name}</b> v{pack.version} · 모드 {mods.length}개 · 미설치 {missing.length}개
              <button onClick={() => run(refresh)}>새로고침</button>
            </p>
            <ul className="mods">
              {mods.map((m) => (
                <li key={m.workshopId}>
                  <span className={m.installed ? 'ok' : 'no'}>{m.installed ? '설치됨' : '미설치'}</span>
                  {m.name}
                  {!m.installed && (
                    <button onClick={() => run(() => window.api.openWorkshop(m.workshopId))}>
                      스팀에서 구독
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section>
        <h2>모드팩 편집 (호스트용)</h2>
        <button onClick={() => setEditing((v) => !v)}>{editing ? '편집기 닫기' : '편집기 열기'}</button>
        {editing && (
          <PackEditor
            initial={pack}
            onMessage={setMsg}
            onUse={(p) =>
              run(async () => {
                setPack(await window.api.usePack(p))
                await refresh()
                setMsg(`'${p.name}' 모드팩을 적용했습니다`)
              })
            }
          />
        )}
      </section>

      <section>
        <h2>2. 게임 실행</h2>
        <p className="hint">
          {paths?.gameDir ? `게임 폴더: ${paths.gameDir}` : '게임 폴더를 찾지 못했습니다 (스팀 설치 확인)'}
        </p>
        <button className="primary" onClick={() => run(() => window.api.launchGame())}>
          좀보이드 실행
        </button>
        <h2 style={{ marginTop: 14 }}>서버 직접 접속 (실험적)</h2>
        <div className="row">
          <input value={host} onChange={(e) => setHost(e.target.value)} placeholder="서버 IP 또는 주소" />
          <input style={{ flex: '0 0 80px' }} value={port} onChange={(e) => setPort(e.target.value)} />
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="비밀번호" />
          <button
            disabled={!host}
            onClick={() =>
              run(async () => {
                await window.api.setSettings({ joinHost: host, joinPort: port })
                await window.api.joinServer(host, port, pw)
                setMsg('실행 인자로 접속을 시도합니다. 메인 메뉴에서 멈추면 클립보드에 복사된 주소를 멀티플레이 → 서버 추가에 붙여넣으세요.')
              })
            }
          >
            접속
          </button>
        </div>
      </section>

      <section>
        <h2>3. 서버 관리 (호스트용)</h2>
        <div className="row">
          <select
            value={ini}
            onChange={(e) => {
              setIni(e.target.value)
              window.api.setSettings({ serverIni: e.target.value })
            }}
          >
            <option value="">서버 설정 선택</option>
            {servers.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button
            disabled={!ini || !pack}
            onClick={() =>
              run(async () => {
                const r = await window.api.applyToServer(ini)
                setMsg(`${r.file} 에 모드 ${r.workshopItems.split(';').length}개 반영 완료`)
              })
            }
          >
            모드팩을 서버에 반영
          </button>
          <button onClick={() => run(() => window.api.startServer())}>서버 시작</button>
        </div>
        {servers.length === 0 && (
          <p className="hint">서버 설정이 없습니다. 게임에서 호스트 → 서버 생성을 한 번 해야 만들어집니다.</p>
        )}
      </section>

      {msg && <div className="msg">{msg}</div>}
    </div>
  )
}

export default App
