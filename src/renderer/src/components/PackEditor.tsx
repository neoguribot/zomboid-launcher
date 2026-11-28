import { useState } from 'react'
import type { ModEntry, ModPack } from '../../../shared/types'

interface Props {
  initial: ModPack | null
  /** 편집한 팩을 앱의 현재 모드팩으로 적용 */
  onUse: (pack: ModPack) => void
  onMessage: (msg: string) => void
}

const clean = (s: string): string[] =>
  s.split(/[;,\s]+/).map((x) => x.trim()).filter(Boolean)

export default function PackEditor({ initial, onUse, onMessage }: Props): React.JSX.Element {
  const [pack, setPack] = useState<ModPack>(initial ?? { name: '우리 모드팩', version: 1, mods: [] })
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)

  const fail = (e: unknown): void =>
    onMessage(String((e as Error).message ?? e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''))

  const update = (i: number, patch: Partial<ModEntry>): void =>
    setPack((p) => ({ ...p, mods: p.mods.map((m, j) => (j === i ? { ...m, ...patch } : m)) }))

  const add = async (): Promise<void> => {
    setBusy(true)
    try {
      const info = await window.api.workshopInfo(input)
      if (pack.mods.some((m) => m.workshopId === info.workshopId)) throw new Error('이미 추가된 모드입니다')
      setPack((p) => ({
        ...p,
        mods: [...p.mods, { workshopId: info.workshopId, name: info.name || info.workshopId, modIds: info.modIds }]
      }))
      setInput('')
      onMessage(
        info.modIdsFound
          ? `추가됨: ${info.name || info.workshopId}`
          : 'Mod ID를 자동으로 찾지 못했습니다. 스팀에서 구독해 설치한 뒤 다시 추가하거나 직접 입력하세요.'
      )
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  const addFromFolder = async (): Promise<void> => {
    setBusy(true)
    try {
      const r = await window.api.scanFolder()
      if (!r) return
      const have = new Set(pack.mods.map((m) => m.workshopId))
      const fresh = r.items.filter((i) => !have.has(i.workshopId))
      setPack((p) => ({
        ...p,
        mods: [...p.mods, ...fresh.map((i) => ({ workshopId: i.workshopId, name: i.name, modIds: i.modIds }))]
      }))
      const parts = [`${fresh.length}개 추가`]
      if (r.items.length - fresh.length) parts.push(`${r.items.length - fresh.length}개는 이미 있어 건너뜀`)
      if (r.skipped.length) parts.push(`${r.skipped.length}개 폴더는 숫자 이름이 아니라 워크숍 ID를 알 수 없어 제외`)
      onMessage(parts.join(' · '))
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  const move = (i: number, d: number): void =>
    setPack((p) => {
      const mods = [...p.mods]
      const j = i + d
      if (j < 0 || j >= mods.length) return p
      ;[mods[i], mods[j]] = [mods[j], mods[i]]
      return { ...p, mods }
    })

  const incomplete = pack.mods.some((m) => m.modIds.length === 0)

  return (
    <div>
      <div className="row">
        <input value={pack.name} onChange={(e) => setPack({ ...pack, name: e.target.value })} placeholder="모드팩 이름" />
        <input
          style={{ flex: '0 0 70px' }}
          type="number"
          min={1}
          value={pack.version}
          onChange={(e) => setPack({ ...pack, version: Number(e.target.value) || 1 })}
          title="모드를 바꿀 때마다 올리세요"
        />
      </div>

      <div className="row" style={{ marginTop: 8 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && input && !busy && add()}
          placeholder="워크숍 URL 또는 ID 붙여넣기"
        />
        <button disabled={!input || busy} onClick={add}>{busy ? '확인 중...' : '추가'}</button>
        <button disabled={busy} onClick={addFromFolder}>폴더에서 추가</button>
      </div>

      <ul className="mods editor">
        {pack.mods.map((m, i) => (
          <li key={m.workshopId}>
            <div className="row">
              <input value={m.name} onChange={(e) => update(i, { name: e.target.value })} />
              <button onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
              <button onClick={() => move(i, 1)} disabled={i === pack.mods.length - 1}>↓</button>
              <button onClick={() => setPack((p) => ({ ...p, mods: p.mods.filter((_, j) => j !== i) }))}>삭제</button>
            </div>
            <input
              className={m.modIds.length ? '' : 'warn'}
              value={m.modIds.join(';')}
              onChange={(e) => update(i, { modIds: clean(e.target.value) })}
              placeholder={`Mod ID (여러 개면 ; 로 구분) · 워크숍 ${m.workshopId}`}
            />
          </li>
        ))}
        {pack.mods.length === 0 && <li className="hint">모드를 추가하세요. 순서가 로드 순서입니다(라이브러리 모드를 위로).</li>}
      </ul>

      {incomplete && <p className="hint">⚠ Mod ID가 비어 있는 모드가 있습니다. 비워 두면 서버에서 로드되지 않습니다.</p>}

      <div className="row" style={{ marginTop: 8 }}>
        <button onClick={() => window.api.openPackFile().then((p) => p && (setPack(p), onMessage('파일을 불러왔습니다')), fail)}>
          파일 열기
        </button>
        <button
          disabled={!pack.mods.length}
          onClick={() => window.api.savePackFile(pack).then((f) => f && onMessage(`저장됨: ${f} — 이 파일을 URL로 공유하세요`), fail)}
        >
          JSON 저장
        </button>
        <button className="primary" disabled={!pack.mods.length || incomplete} onClick={() => onUse(pack)}>
          이 모드팩 사용
        </button>
      </div>
    </div>
  )
}
