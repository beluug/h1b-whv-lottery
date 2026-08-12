import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BarChart3, Check, ChevronRight, Clock3, Download, Globe2, History,
  Info, Moon, RotateCcw, Settings2, Share2, Sparkles, Trash2, Volume2,
  VolumeX, X, Zap,
} from 'lucide-react'
import { H1B_OFFICIAL, H1B_SPLIT, WHV_YEARS, runTrials, secureRandom } from './data'
import { copy } from './i18n'

const HISTORY_KEY = 'visa-wheel-history-v2'
const SETTINGS_KEY = 'visa-wheel-settings-v2'

function readStored(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

function pct(value) {
  return `${Number(value).toFixed(value < 10 ? 2 : 1)}%`
}

function roman(level) {
  return ['I', 'II', 'III', 'IV'][level - 1]
}

function toggleSound(enabled, won) {
  if (!enabled) return
  try {
    const context = new (window.AudioContext || window.webkitAudioContext)()
    const now = context.currentTime
    const notes = won ? [523, 659, 784] : [330, 262]
    notes.forEach((frequency, index) => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.frequency.value = frequency
      oscillator.type = 'sine'
      gain.gain.setValueAtTime(0.0001, now + index * 0.12)
      gain.gain.exponentialRampToValueAtTime(0.12, now + index * 0.12 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.12 + 0.18)
      oscillator.connect(gain).connect(context.destination)
      oscillator.start(now + index * 0.12)
      oscillator.stop(now + index * 0.12 + 0.2)
    })
  } catch { /* audio is optional */ }
}

function Wheel({ probability, spinning, rotation, onDone, lang }) {
  const t = copy[lang]
  const winDegrees = probability * 3.6
  const style = {
    '--probability': `${winDegrees}deg`,
    transform: `rotate(${rotation}deg)`,
    transition: spinning ? 'transform 3.4s cubic-bezier(.12,.72,.08,1)' : 'none',
  }
  return (
    <div className="wheel-stage" aria-label={`${t.chance}: ${pct(probability)}`}>
      <div className="pointer"><span /></div>
      <div className="wheel-shell">
        <div className="wheel" style={style} onTransitionEnd={onDone}>
          <div className="wheel-rings" />
        </div>
        <div className="wheel-center">
          <span>{t.chance}</span>
          <strong>{pct(probability)}</strong>
          <small>{t.win} / {t.lose}</small>
        </div>
      </div>
      <div className="wheel-key">
        <span><i className="key-win" />{t.win} {pct(probability)}</span>
        <span><i className="key-lose" />{t.lose} {pct(100 - probability)}</span>
      </div>
    </div>
  )
}

function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
      <section className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <header><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close"><X size={20} /></button></header>
        <div className="modal-content">{children}</div>
      </section>
    </div>
  )
}

export default function App() {
  const initialSettings = readStored(SETTINGS_KEY, { lang: 'zh', dark: true, sound: false, vibration: true })
  const [lang, setLang] = useState(initialSettings.lang)
  const [dark, setDark] = useState(initialSettings.dark)
  const [sound, setSound] = useState(initialSettings.sound)
  const [vibration, setVibration] = useState(initialSettings.vibration)
  const [visa, setVisa] = useState('whv')
  const [year, setYear] = useState('2026-27')
  const [scenario, setScenario] = useState('neutral')
  const [level, setLevel] = useState(2)
  const [masters, setMasters] = useState(true)
  const [h1bModel, setH1bModel] = useState('split')
  const [customMode, setCustomMode] = useState(false)
  const [customChance, setCustomChance] = useState(25)
  const [spinning, setSpinning] = useState(false)
  const [rotation, setRotation] = useState(0)
  const [pendingResult, setPendingResult] = useState(null)
  const [result, setResult] = useState(null)
  const [batchSize, setBatchSize] = useState(1000)
  const [batchResult, setBatchResult] = useState(null)
  const [history, setHistory] = useState(() => readStored(HISTORY_KEY, []))
  const [modal, setModal] = useState(null)
  const [installPrompt, setInstallPrompt] = useState(null)
  const t = copy[lang]
  const resultRef = useRef(null)

  const selectedYear = WHV_YEARS.find(item => item.id === year) || WHV_YEARS[0]
  const baseProbability = useMemo(() => {
    if (visa === 'whv') return selectedYear[scenario]
    if (h1bModel === 'official') return H1B_OFFICIAL[level - 1]
    return (masters ? H1B_SPLIT.masters : H1B_SPLIT.regular)[level - 1]
  }, [visa, selectedYear, scenario, h1bModel, level, masters])
  const probability = customMode ? Math.min(100, Math.max(0, Number(customChance) || 0)) : baseProbability

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ lang, dark, sound, vibration }))
  }, [lang, dark, sound, vibration])

  useEffect(() => localStorage.setItem(HISTORY_KEY, JSON.stringify(history)), [history])

  useEffect(() => {
    const handler = event => { event.preventDefault(); setInstallPrompt(event) }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  useEffect(() => {
    setBatchResult(null)
    setResult(null)
  }, [visa, year, scenario, level, masters, h1bModel, customMode, customChance])

  const descriptor = visa === 'whv'
    ? `${year} · ${t[scenario]}`
    : `Level ${roman(level)} · ${h1bModel === 'official' ? t.official : (masters ? t.qualified : t.unqualified)}`

  function spin() {
    if (spinning) return
    setResult(null)
    const won = secureRandom() < probability / 100
    const winDegrees = probability * 3.6
    const start = won ? 0 : winDegrees
    const span = won ? winDegrees : 360 - winDegrees
    const safePadding = Math.min(5, span * 0.12)
    const targetAngle = start + safePadding + secureRandom() * Math.max(0.1, span - safePadding * 2)
    const normalized = ((rotation % 360) + 360) % 360
    const delta = 360 * 6 + ((360 - targetAngle - normalized + 360) % 360)
    setPendingResult({ won, probability, descriptor, visa })
    setSpinning(true)
    requestAnimationFrame(() => setRotation(value => value + delta))
  }

  function finishSpin() {
    if (!spinning || !pendingResult) return
    setSpinning(false)
    setResult(pendingResult)
    toggleSound(sound, pendingResult.won)
    if (vibration && navigator.vibrate) navigator.vibrate(pendingResult.won ? [80, 50, 140] : [90])
    const item = {
      id: `${Date.now()}-${Math.random()}`,
      visa: pendingResult.visa,
      descriptor: pendingResult.descriptor,
      probability: pendingResult.probability,
      won: pendingResult.won,
      at: new Date().toISOString(),
    }
    setHistory(items => [item, ...items].slice(0, 30))
    setPendingResult(null)
  }

  function simulateBatch() {
    const wins = runTrials(probability, batchSize)
    setBatchResult({ count: batchSize, wins, rate: wins / batchSize * 100 })
    if (vibration && navigator.vibrate) navigator.vibrate(30)
  }

  async function shareResult() {
    if (!result) return
    const canvas = document.createElement('canvas')
    canvas.width = 1080; canvas.height = 1080
    const ctx = canvas.getContext('2d')
    const gradient = ctx.createLinearGradient(0, 0, 1080, 1080)
    gradient.addColorStop(0, '#071827'); gradient.addColorStop(1, '#12364c')
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1080, 1080)
    ctx.fillStyle = result.won ? '#55dfb8' : '#ffb86b'
    ctx.beginPath(); ctx.arc(540, 370, 190, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#071827'; ctx.font = 'bold 200px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(result.won ? '✓' : '×', 540, 440)
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 62px sans-serif'; ctx.fillText(result.won ? t.resultWin : t.resultLose, 540, 670)
    ctx.fillStyle = '#a9becb'; ctx.font = '36px sans-serif'; ctx.fillText(`${result.visa.toUpperCase()} · ${result.descriptor}`, 540, 740)
    ctx.fillStyle = '#e8b75c'; ctx.font = 'bold 76px sans-serif'; ctx.fillText(pct(result.probability), 540, 850)
    ctx.fillStyle = '#718b9b'; ctx.font = '28px sans-serif'; ctx.fillText(t.appName, 540, 970)
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
    const file = new File([blob], 'visa-lottery-result.png', { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ title: t.appName, text: `${result.won ? t.resultWin : t.resultLose} · ${pct(result.probability)}`, files: [file] })
    } else {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob); link.download = file.name; link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    }
  }

  async function installApp() {
    if (!installPrompt) return
    installPrompt.prompt()
    await installPrompt.userChoice
    setInstallPrompt(null)
  }

  const dataKind = visa === 'whv' ? t[selectedYear.kind] : (h1bModel === 'official' ? t.official : t.split)

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><span /></div>
          <div><h1>{t.appName}</h1><p>{t.subtitle}</p></div>
        </div>
        <div className="top-actions">
          {installPrompt && <button className="text-button install-button" onClick={installApp}><Download size={16} />{t.install}</button>}
          <button className="icon-button" onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')} aria-label={t.language}><Globe2 size={19} /></button>
          <button className="icon-button" onClick={() => setModal('settings')} aria-label={t.settings}><Settings2 size={19} /></button>
          <button className="icon-button" onClick={() => setModal('about')} aria-label={t.about}><Info size={19} /></button>
        </div>
      </header>

      <main>
        <nav className="visa-tabs" aria-label="Visa type">
          <button disabled={spinning} className={visa === 'whv' ? 'active' : ''} onClick={() => setVisa('whv')}><span className="flag-dot au">AU</span>{t.whv}</button>
          <button disabled={spinning} className={visa === 'h1b' ? 'active' : ''} onClick={() => setVisa('h1b')}><span className="flag-dot us">US</span>{t.h1b}</button>
        </nav>

        <section className="simulator-grid">
          <article className="wheel-card panel">
            <div className="section-heading">
              <div><span className="eyebrow">{visa === 'whv' ? 'SUBCLASS 462' : 'FY 2027 MODEL'}</span><h2>{descriptor}</h2></div>
              <span className="data-badge">{dataKind}</span>
            </div>
            <Wheel probability={probability} spinning={spinning} rotation={rotation} onDone={finishSpin} lang={lang} />
            <button className="primary-button" onClick={spin} disabled={spinning}>
              <Zap size={19} fill="currentColor" />{spinning ? t.spinning : (result ? t.again : t.spin)}
            </button>
            {result && (
              <div ref={resultRef} className={`result-banner ${result.won ? 'won' : 'lost'}`}>
                <div className="result-icon">{result.won ? <Check size={27} /> : <X size={27} />}</div>
                <div><strong>{result.won ? t.resultWin : t.resultLose}</strong><span>{t.resultNote}</span></div>
                <button className="icon-button" onClick={shareResult} aria-label={t.share}><Share2 size={19} /></button>
              </div>
            )}
          </article>

          <aside className="controls-card panel">
            <div className="section-heading compact"><div><span className="eyebrow">CONFIGURATION</span><h2>{visa === 'whv' ? t.year : t.level}</h2></div></div>
            {visa === 'whv' ? (
              <>
                <div className="year-list">
                  {WHV_YEARS.map(item => (
                    <button disabled={spinning} key={item.id} className={year === item.id ? 'selected' : ''} onClick={() => setYear(item.id)}>
                      <span><strong>{item.id}</strong><small>{t[item.kind]}</small></span>
                      <b>{pct(item[scenario])}</b><ChevronRight size={17} />
                    </button>
                  ))}
                </div>
                <label className="field-label">{t.scenario}</label>
                <div className="segmented three">
                  {['neutral', 'stable', 'growth'].map(item => <button disabled={spinning} key={item} className={scenario === item ? 'active' : ''} onClick={() => setScenario(item)}>{t[item]}</button>)}
                </div>
              </>
            ) : (
              <>
                <div className="level-grid">
                  {[1, 2, 3, 4].map(item => <button disabled={spinning} key={item} className={level === item ? 'selected' : ''} onClick={() => setLevel(item)}><small>LEVEL</small><strong>{roman(item)}</strong><span>{item}×</span></button>)}
                </div>
                <label className="field-label">{t.degree}</label>
                <div className={`segmented ${h1bModel === 'official' ? 'disabled' : ''}`}>
                  <button disabled={spinning} className={!masters ? 'active' : ''} onClick={() => h1bModel !== 'official' && setMasters(false)}>{t.unqualified}</button>
                  <button disabled={spinning} className={masters ? 'active' : ''} onClick={() => h1bModel !== 'official' && setMasters(true)}>{t.qualified}</button>
                </div>
                <label className="field-label">{t.h1bModel}</label>
                <div className="model-options">
                  <button disabled={spinning} className={h1bModel === 'split' ? 'selected' : ''} onClick={() => setH1bModel('split')}><span><strong>{t.split}</strong><small>12.4%–69.5%</small></span><i /></button>
                  <button disabled={spinning} className={h1bModel === 'official' ? 'selected' : ''} onClick={() => setH1bModel('official')}><span><strong>{t.official}</strong><small>15.29%–61.16%</small></span><i /></button>
                </div>
                {h1bModel === 'official' && <p className="inline-note"><Info size={14} />{t.officialNote}</p>}
              </>
            )}
            <div className="custom-row">
              <label><span>{t.custom}</span><input disabled={spinning} type="checkbox" checked={customMode} onChange={event => setCustomMode(event.target.checked)} /></label>
              {customMode && <div className="custom-input"><input disabled={spinning} type="number" min="0" max="100" step="0.01" value={customChance} onChange={event => setCustomChance(event.target.value)} /><span>%</span></div>}
            </div>
            {customMode && <p className="inline-note warning"><Info size={14} />{t.customWarn}</p>}
          </aside>
        </section>

        <section className="lower-grid">
          <article className="panel batch-card">
            <div className="section-heading compact"><div><span className="eyebrow">MONTE CARLO</span><h2>{t.batch}</h2></div><BarChart3 size={22} /></div>
            <div className="batch-sizes">
              {[10, 100, 1000, 10000].map(size => <button key={size} className={batchSize === size ? 'active' : ''} onClick={() => setBatchSize(size)}>{size.toLocaleString()} {t.trials}</button>)}
            </div>
            <button className="secondary-button" onClick={simulateBatch}><Sparkles size={17} />{t.run}</button>
            {batchResult && (
              <div className="metrics">
                <div><span>{t.simulated}</span><strong>{pct(batchResult.rate)}</strong></div>
                <div><span>{t.wins}</span><strong>{batchResult.wins.toLocaleString()} / {batchResult.count.toLocaleString()}</strong></div>
                <div><span>{t.theoretical}</span><strong>{pct(probability)}</strong></div>
                <div><span>{t.deviation}</span><strong className={Math.abs(batchResult.rate - probability) < 1 ? 'good' : ''}>{(batchResult.rate - probability).toFixed(2)} pp</strong></div>
              </div>
            )}
          </article>

          <article className="panel history-card">
            <div className="section-heading compact">
              <div><span className="eyebrow">LOCAL ONLY</span><h2>{t.history}</h2></div>
              {history.length > 0 && <button className="text-button danger" onClick={() => setHistory([])}><Trash2 size={15} />{t.clear}</button>}
            </div>
            {history.length === 0 ? <div className="empty-state"><History size={29} /><span>{t.empty}</span></div> : (
              <div className="history-list">
                {history.slice(0, 8).map(item => (
                  <div key={item.id}>
                    <span className={`history-status ${item.won ? 'won' : 'lost'}`}>{item.won ? <Check size={14} /> : <X size={14} />}</span>
                    <span><strong>{item.visa.toUpperCase()} · {item.won ? t.historyWin : t.historyLose}</strong><small>{item.descriptor}</small></span>
                    <b>{pct(item.probability)}</b>
                    <time><Clock3 size={12} />{new Date(item.at).toLocaleTimeString(lang === 'zh' ? 'zh-CN' : 'en', { hour: '2-digit', minute: '2-digit' })}</time>
                  </div>
                ))}
              </div>
            )}
          </article>
        </section>

        <footer><p>{t.disclaimer}</p><span>{t.privacy}</span></footer>
      </main>

      {modal === 'settings' && <Modal title={t.settings} onClose={() => setModal(null)}>
        <div className="setting-list">
          <label><span><Volume2 size={19} />{t.sound}</span><input type="checkbox" checked={sound} onChange={event => setSound(event.target.checked)} /></label>
          <label><span><Zap size={19} />{t.vibration}</span><input type="checkbox" checked={vibration} onChange={event => setVibration(event.target.checked)} /></label>
          <label><span><Moon size={19} />{t.theme}</span><input type="checkbox" checked={dark} onChange={event => setDark(event.target.checked)} /></label>
          <button onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}><span><Globe2 size={19} />{t.language}</span><ChevronRight size={18} /></button>
        </div>
      </Modal>}

      {modal === 'about' && <Modal title={t.about} onClose={() => setModal(null)}>
        <div className="about-copy">
          <div className="about-stat"><span>WHV</span><strong>8.81%–14.64%</strong><small>2024–25 → 2028–29</small></div>
          <div className="about-stat"><span>H-1B</span><strong>1× / 2× / 3× / 4×</strong><small>OEWS Levels I–IV</small></div>
          <p>{t.sourceWhv}</p><p>{t.sourceH1b}</p><p className="disclaimer-box">{t.disclaimer}</p>
          <a href="https://www.federalregister.gov/documents/2025/12/29/2025-23853/weighted-selection-process-for-registrants-and-petitioners-seeking-to-file-cap-subject-h-1b" target="_blank" rel="noreferrer">DHS H-1B Final Rule <ChevronRight size={15} /></a>
          <a href="https://www.homeaffairs.gov.au/research-and-stats/files/working-holiday-report-june-25.PDF" target="_blank" rel="noreferrer">Australia WHM Report 2024–25 <ChevronRight size={15} /></a>
        </div>
      </Modal>}
    </div>
  )
}
