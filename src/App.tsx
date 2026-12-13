import { useEffect, useRef, useState } from 'react'
import {
  DICTATION_FIELDS,
  FIELDS,
  GROUPS,
  createId,
  hasContent,
  type FieldId,
  type Report,
} from './schema'
import {
  createReport,
  loadDraft,
  loadReports,
  loadSettings,
  saveDraft,
  saveReports,
  saveSettings,
  type Settings,
} from './storage'
import { normalizeValue } from './normalize'
import { parseDictation } from './parseDictation'
import { useSpeech } from './useSpeech'
import { FieldInput } from './components/FieldInput'
import { DictationSheet } from './components/DictationSheet'
import { FreeDictationSheet, type CapturedChunk } from './components/FreeDictationSheet'
import { PreviewModal } from './components/PreviewModal'
import { ReportsView } from './components/ReportsView'
import { SettingsModal } from './components/SettingsModal'
import {
  DocIcon,
  ListIcon,
  MicIcon,
  PlusIcon,
  SaveIcon,
  SettingsIcon,
} from './components/Icons'

type View = 'editor' | 'reports'

export default function App() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings())
  const [report, setReport] = useState<Report>(() => loadDraft() ?? createReport(loadSettings()))
  const [reports, setReports] = useState<Report[]>(() => loadReports())
  const [view, setView] = useState<View>('editor')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetMode, setSheetMode] = useState<'guided' | 'named'>('guided')
  const [dictField, setDictField] = useState<FieldId>('fecha')
  const [namedActive, setNamedActive] = useState<FieldId | null>(null)
  const [captured, setCaptured] = useState<CapturedChunk[]>([])
  const [previewing, setPreviewing] = useState<Report | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<number | null>(null)

  const reportRef = useRef(report)
  const settingsRef = useRef(settings)
  const toastTimer = useRef<number | null>(null)
  const advanceTimer = useRef<number | null>(null)

  useEffect(() => {
    reportRef.current = report
  }, [report])

  useEffect(() => {
    settingsRef.current = settings
  }, [settings])

  // Borrador automático: nunca se pierde lo escrito o dictado.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveDraft(report)
      setSavedAt(Date.now())
    }, 350)
    return () => window.clearTimeout(timer)
  }, [report])

  useEffect(() => {
    const locked = sheetOpen || previewing !== null || settingsOpen
    document.body.classList.toggle('no-scroll', locked)
    return () => document.body.classList.remove('no-scroll')
  }, [sheetOpen, previewing, settingsOpen])

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
      if (advanceTimer.current) window.clearTimeout(advanceTimer.current)
    }
  }, [])

  const notify = (message: string) => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 3400)
  }

  // ---------- Dictado ----------
  const dictationRef = useRef<{
    field: FieldId | null
    mode: 'guided' | 'single' | 'named'
  } | null>(null)
  const rawRef = useRef('')
  const chunksRef = useRef(0)
  const pendingNextRef = useRef(false)
  const suppressEndRef = useRef(false)
  const startApiRef = useRef<{ start: () => boolean; stop: () => void }>({
    start: () => false,
    stop: () => {},
  })
  const advanceRef = useRef<() => void>(() => {})

  // Dictado libre: «Paciente, José Gómez».
  const freeRef = useRef<{ field: FieldId | null; raw: string }>({ field: null, raw: '' })
  const undoRef = useRef<Report[]>([])
  const chunkIdRef = useRef(0)

  const clearAdvanceTimer = () => {
    if (advanceTimer.current !== null) {
      window.clearTimeout(advanceTimer.current)
      advanceTimer.current = null
    }
  }

  const applyNamedChunk = (chunk: string) => {
    const target = dictationRef.current
    if (!target || target.mode !== 'named') return

    const parsed = parseDictation(chunk, freeRef.current.field)

    if (parsed.pieces.length === 0) {
      if (parsed.lastField && parsed.lastField !== freeRef.current.field) {
        freeRef.current = { field: parsed.lastField, raw: '' }
        setNamedActive(parsed.lastField)
      } else if (!parsed.lastField && !freeRef.current.field) {
        notify('Di primero el nombre del campo: «Paciente, José Gómez».')
      }
      return
    }

    const current = reportRef.current
    const next: Report = { ...current }
    const lines: CapturedChunk['lines'] = []
    let failure: string | null = null

    for (const piece of parsed.pieces) {
      const base =
        piece.append && freeRef.current.field === piece.field ? freeRef.current.raw : ''
      const rawValue = base ? `${base} ${piece.value}` : piece.value
      const result = normalizeValue(piece.field, rawValue)

      freeRef.current = { field: piece.field, raw: rawValue }
      if (!result.ok) {
        failure = result.error ?? 'No se ha entendido el dictado.'
        continue
      }

      next[piece.field] = result.value
      lines.push({ field: piece.field, value: result.value })
    }

    if (parsed.lastField && freeRef.current.field !== parsed.lastField) {
      freeRef.current = { field: parsed.lastField, raw: '' }
    }
    if (parsed.lastField) setNamedActive(parsed.lastField)

    if (lines.length === 0) {
      if (failure) notify(failure)
      return
    }

    undoRef.current = [...undoRef.current.slice(-19), current]
    reportRef.current = next
    setReport(next)
    chunkIdRef.current += 1
    const entry: CapturedChunk = { id: chunkIdRef.current, lines }
    setCaptured((previous) => [entry, ...previous].slice(0, 8))
  }

  const applyChunk = (chunk: string) => {
    const target = dictationRef.current
    if (!target) return
    if (target.mode === 'named' || target.field === null) {
      applyNamedChunk(chunk)
      return
    }
    if (chunksRef.current === 0) rawRef.current = ''
    rawRef.current = rawRef.current ? `${rawRef.current} ${chunk}` : chunk
    chunksRef.current += 1
    const field = target.field
    const result = normalizeValue(field, rawRef.current)
    if (!result.ok) {
      notify(result.error ?? 'No se ha entendido el dictado.')
      return
    }
    setReport((current) => ({ ...current, [field]: result.value }))
  }

  const handleEnd = () => {
    if (pendingNextRef.current) {
      pendingNextRef.current = false
      advanceRef.current()
      return
    }
    if (suppressEndRef.current) {
      suppressEndRef.current = false
      return
    }
    const target = dictationRef.current
    if (!target || target.mode !== 'guided' || !target.field) return
    if (!settingsRef.current.autoAdvance) return
    clearAdvanceTimer()
    advanceTimer.current = window.setTimeout(() => advanceRef.current(), 950)
  }

  const speech = useSpeech({
    onFinalChunk: applyChunk,
    onEnd: handleEnd,
    onError: notify,
    silenceMs: () => {
      const target = dictationRef.current
      if (!target) return 2400
      if (target.mode === 'named') return 6000
      return target.field === 'observaciones' ? 4500 : 2400
    },
  })

  useEffect(() => {
    startApiRef.current = { start: speech.start, stop: speech.stop }
  })

  const beginField = (field: FieldId, mode: 'guided' | 'single', autoStart = true) => {
    clearAdvanceTimer()
    setDictField(field)
    setSheetMode('guided')
    dictationRef.current = { field, mode }
    rawRef.current = ''
    chunksRef.current = 0
    pendingNextRef.current = false
    suppressEndRef.current = false
    setSheetOpen(true)
    if (autoStart) speech.start()
  }

  const stopDictation = () => {
    clearAdvanceTimer()
    pendingNextRef.current = false
    suppressEndRef.current = true
    dictationRef.current = null
    setSheetOpen(false)
    speech.stop()
    window.setTimeout(() => {
      suppressEndRef.current = false
    }, 600)
  }

  const advance = () => {
    const target = dictationRef.current
    if (!target || target.field === null) return
    const index = DICTATION_FIELDS.findIndex((field) => field.id === target.field)
    const next = DICTATION_FIELDS[index + 1]
    if (!next) {
      stopDictation()
      notify('Dictado completado')
      if ('vibrate' in navigator) navigator.vibrate?.(30)
      return
    }
    beginField(next.id, 'guided')
    if ('vibrate' in navigator) navigator.vibrate?.(12)
  }

  useEffect(() => {
    advanceRef.current = advance
  })

  const handleNext = () => {
    clearAdvanceTimer()
    if (!dictationRef.current) return
    if (speech.listening) {
      pendingNextRef.current = true
      speech.stop()
    } else {
      advanceRef.current()
    }
  }

  const handleRetry = () => {
    const target = dictationRef.current
    if (!target || target.field === null) return
    const field = target.field
    setReport((current) => ({ ...current, [field]: '' }))
    rawRef.current = ''
    chunksRef.current = 0
    clearAdvanceTimer()
    if (speech.listening) {
      suppressEndRef.current = true
      speech.stop()
      window.setTimeout(() => {
        if (!dictationRef.current) return
        suppressEndRef.current = false
        speech.start()
      }, 500)
    } else {
      speech.start()
    }
  }

  const startGuided = () => {
    if (!speech.supported) {
      notify('Este navegador no permite dictado por voz. Escribe los campos o usa Chrome, Edge o Safari.')
      return
    }
    const firstEmpty = DICTATION_FIELDS.find(
      (field) => !reportRef.current[field.id].trim(),
    )
    beginField((firstEmpty ?? DICTATION_FIELDS[0]).id, 'guided')
  }

  const startField = (field: FieldId) => {
    if (!speech.supported) {
      notify('Este navegador no permite dictado por voz. Escribe los campos o usa Chrome, Edge o Safari.')
      return
    }
    beginField(field, 'single')
  }

  const beginNamed = () => {
    if (!speech.supported) {
      notify('Este navegador no permite dictado por voz. Escribe los campos o usa Chrome, Edge o Safari.')
      return
    }
    clearAdvanceTimer()
    dictationRef.current = { field: null, mode: 'named' }
    rawRef.current = ''
    chunksRef.current = 0
    pendingNextRef.current = false
    suppressEndRef.current = false
    freeRef.current = { field: null, raw: '' }
    undoRef.current = []
    chunkIdRef.current = 0
    setCaptured([])
    setNamedActive(null)
    setSheetMode('named')
    setSheetOpen(true)
    speech.start()
  }

  const undoNamed = () => {
    const previous = undoRef.current.pop()
    if (!previous) return
    reportRef.current = previous
    setReport(previous)
    setCaptured((current) => current.slice(1))
    freeRef.current = { field: null, raw: '' }
    setNamedActive(null)
    notify('Último dictado deshecho')
  }

  const startMain = () => {
    if (settingsRef.current.dictationMode === 'guided') startGuided()
    else beginNamed()
  }

  const changeDictationMode = (mode: Settings['dictationMode']) => {
    if (settingsRef.current.dictationMode === mode) return
    const next = { ...settingsRef.current, dictationMode: mode }
    setSettings(next)
    saveSettings(next)
  }

  const toggleMic = () => {
    if (speech.listening) speech.stop()
    else speech.start()
  }

  const toggleAutoAdvance = () => {
    const next = { ...settingsRef.current, autoAdvance: !settingsRef.current.autoAdvance }
    setSettings(next)
    saveSettings(next)
  }

  // ---------- Informes ----------
  const persist = (target: Report) => {
    const updated = { ...target, updatedAt: Date.now() }
    setReports((current) => {
      const exists = current.some((item) => item.id === updated.id)
      const next = exists
        ? current.map((item) => (item.id === updated.id ? updated : item))
        : [updated, ...current]
      saveReports(next)
      return next
    })
    if (reportRef.current.id === updated.id) {
      setReport(updated)
      saveDraft(updated)
    }
    notify('Informe guardado')
  }

  const saveCurrent = () => persist(reportRef.current)

  const startNew = () => {
    if (
      hasContent(reportRef.current) &&
      !window.confirm(
        '¿Empezar un informe nuevo? Se perderán los cambios no guardados del borrador actual.',
      )
    ) {
      return
    }
    stopDictation()
    const fresh = createReport(settingsRef.current)
    setReport(fresh)
    saveDraft(fresh)
    setView('editor')
    notify('Informe nuevo')
  }

  const openReport = (target: Report) => {
    stopDictation()
    const copy = { ...target }
    setReport(copy)
    saveDraft(copy)
    setView('editor')
    setPreviewing(null)
  }

  const duplicateReport = (target: Report) => {
    const now = Date.now()
    const copy: Report = { ...target, id: createId(), createdAt: now, updatedAt: now }
    setReports((current) => {
      const next = [copy, ...current]
      saveReports(next)
      return next
    })
    notify('Informe duplicado')
  }

  const deleteReport = (id: string) => {
    setReports((current) => {
      const next = current.filter((item) => item.id !== id)
      saveReports(next)
      return next
    })
    notify('Informe eliminado')
  }

  const applySettings = (next: Settings) => {
    setSettings(next)
    saveSettings(next)
    if (!reportRef.current.veterinario.trim()) {
      setReport((current) => ({ ...current, veterinario: next.defaultVet }))
    }
    notify('Ajustes guardados')
  }

  const currentField = FIELDS.find((field) => field.id === dictField) ?? FIELDS[0]
  const dictIndex = Math.max(
    0,
    DICTATION_FIELDS.findIndex((field) => field.id === dictField),
  )

  return (
    <>
      <div className="app">
        <header className="topbar">
          <div className="topbar-inner">
            {view === 'reports' ? (
              <button
                type="button"
                className="brand brand-button"
                onClick={() => setView('editor')}
                aria-label="Volver al informe"
              >
                <img
                  className="brand-logo"
                  src="./logo.png"
                  alt="Clínica Equina Mare Nostrum"
                />
              </button>
            ) : (
              <div className="brand">
                <img
                  className="brand-logo"
                  src="./logo.png"
                  alt="Clínica Equina Mare Nostrum"
                />
              </div>
            )}

            <div className="topbar-actions">
              {view === 'editor' ? (
                <button
                  type="button"
                  className="icon-btn"
                  onClick={startNew}
                  aria-label="Nuevo informe"
                  title="Nuevo informe"
                >
                  <PlusIcon />
                </button>
              ) : null}
              <button
                type="button"
                className={`icon-btn ${view === 'reports' ? 'is-active' : ''}`}
                onClick={() => setView(view === 'reports' ? 'editor' : 'reports')}
                aria-label="Informes guardados"
                title="Informes guardados"
              >
                <ListIcon />
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSettingsOpen(true)}
                aria-label="Ajustes"
                title="Ajustes"
              >
                <SettingsIcon />
              </button>
            </div>
          </div>
        </header>

        <main className="container">
          {view === 'editor' ? (
            <>
              <section className="hero">
                <div className="hero-text">
                  <p className="eyebrow">Informe clínico</p>
                  <h1>{settings.reportTitle || 'Informe veterinario'}</h1>
                  <p className="muted">
                    Dicta los campos diciendo su nombre o uno a uno, y escribe lo que
                    prefieras. Todo se guarda solo en este dispositivo.
                  </p>
                </div>
                <span className={`saved-pill ${savedAt ? 'is-saved' : ''}`}>
                  {savedAt ? 'Borrador guardado' : 'Borrador'}
                </span>
              </section>

              <div className="dict-mode">
                <div className="dict-mode-row">
                  <span className="dict-mode-title">Dictado</span>
                  <div className="segmented" role="group" aria-label="Modo de dictado">
                    <button
                      type="button"
                      className={settings.dictationMode === 'named' ? 'is-active' : ''}
                      onClick={() => changeDictationMode('named')}
                      aria-pressed={settings.dictationMode === 'named'}
                    >
                      Digo el campo
                    </button>
                    <button
                      type="button"
                      className={settings.dictationMode === 'guided' ? 'is-active' : ''}
                      onClick={() => changeDictationMode('guided')}
                      aria-pressed={settings.dictationMode === 'guided'}
                    >
                      Campo a campo
                    </button>
                  </div>
                </div>
                <p className="dict-mode-hint">
                  {settings.dictationMode === 'named' ? (
                    <>
                      Di el nombre del campo y su valor: <strong>«Paciente, José Gómez»</strong>. Haz
                      una pausa breve entre campos.
                    </>
                  ) : (
                    <>El dictado te guía campo a campo y avanza solo al dejar de hablar.</>
                  )}
                </p>
              </div>

              {!speech.supported ? (
                <p className="notice notice-warn">
                  Este navegador no admite dictado por voz. Puedes escribir los campos o
                  abrir la app en Chrome, Edge o Safari (iOS 14.5 o superior).
                </p>
              ) : null}

              <form className="form" onSubmit={(event) => event.preventDefault()}>
                {GROUPS.map((group) => (
                  <section className="card" key={group.id}>
                    <header className="card-head">
                      <h2>{group.title}</h2>
                      {group.description ? <p>{group.description}</p> : null}
                    </header>
                    <div className="field-grid">
                      {group.fields.map((field) => (
                        <FieldInput
                          key={field.id}
                          field={field}
                          value={report[field.id]}
                          dictating={sheetOpen && sheetMode === 'guided' && dictField === field.id}
                          listening={speech.listening}
                          interim={speech.interim}
                          onChange={(value) =>
                            setReport((current) => ({ ...current, [field.id]: value }))
                          }
                          onDictate={() => startField(field.id)}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </form>

              <p className="tip">
                Prueba a dictar «hoy» para la fecha o «once años» para la edad: los números
                se convierten solos. Las observaciones admiten dictado largo.
              </p>
            </>
          ) : (
            <ReportsView
              reports={reports}
              onNew={startNew}
              onOpen={openReport}
              onPreview={setPreviewing}
              onDuplicate={duplicateReport}
              onDelete={deleteReport}
            />
          )}
        </main>

        {view === 'editor' ? (
          <nav className="actionbar" aria-label="Acciones del informe">
            <button type="button" className="action-btn" onClick={saveCurrent}>
              <SaveIcon size={21} />
              <span>Guardar</span>
            </button>
            <button type="button" className="action-btn action-main" onClick={startMain}>
              <MicIcon size={23} />
              <span>
                {settings.dictationMode === 'named' ? 'Dictar por campos' : 'Dictar informe'}
              </span>
            </button>
            <button
              type="button"
              className="action-btn"
              onClick={() => setPreviewing({ ...reportRef.current })}
            >
              <DocIcon size={21} />
              <span>Informe</span>
            </button>
          </nav>
        ) : null}
      </div>

      <DictationSheet
        open={sheetOpen && sheetMode === 'guided'}
        field={currentField}
        value={report[currentField.id]}
        interim={speech.interim}
        listening={speech.listening}
        error={speech.error}
        index={dictIndex}
        total={DICTATION_FIELDS.length}
        autoAdvance={settings.autoAdvance}
        onClose={stopDictation}
        onToggleMic={toggleMic}
        onNext={handleNext}
        onSkip={handleNext}
        onRetry={handleRetry}
        onToggleAutoAdvance={toggleAutoAdvance}
      />

      <FreeDictationSheet
        open={sheetOpen && sheetMode === 'named'}
        listening={speech.listening}
        interim={speech.interim}
        error={speech.error}
        activeField={namedActive}
        captured={captured}
        onClose={stopDictation}
        onToggleMic={toggleMic}
        onUndo={undoNamed}
      />

      <PreviewModal
        open={previewing !== null}
        report={previewing ?? report}
        settings={settings}
        onClose={() => setPreviewing(null)}
        onSave={() => {
          if (previewing) persist(previewing)
        }}
        onNotify={notify}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        speechSupported={speech.supported}
        onClose={() => setSettingsOpen(false)}
        onSave={applySettings}
      />

      {toast ? <div className="toast">{toast}</div> : null}
    </>
  )
}
