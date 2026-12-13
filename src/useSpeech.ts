import { useCallback, useEffect, useRef, useState } from 'react'

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': 'Permiso de micrófono denegado. Actívalo en los ajustes del navegador.',
  'service-not-allowed': 'El navegador no permite usar el micrófono en esta página.',
  'audio-capture': 'No se encuentra el micrófono.',
  network: 'Sin conexión para el reconocimiento de voz.',
  'language-not-supported': 'El idioma español no está disponible en este navegador.',
}

export interface SpeechOptions {
  lang?: string
  onFinalChunk: (text: string) => void
  onEnd?: () => void
  onStart?: () => void
  onError?: (message: string) => void
  /** Silencio (ms) tras el cual se detiene el dictado. */
  silenceMs?: () => number
}

export interface SpeechApi {
  supported: boolean
  listening: boolean
  interim: string
  error: string | null
  start: () => boolean
  stop: () => void
  clearError: () => void
}

export function useSpeech(options: SpeechOptions): SpeechApi {
  const optionsRef = useRef(options)
  optionsRef.current = options

  const [supported] = useState(
    () =>
      typeof window !== 'undefined' &&
      Boolean(window.SpeechRecognition || window.webkitSpeechRecognition),
  )
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState<string | null>(null)

  const recognitionRef = useRef<SRRecognition | null>(null)
  const wantRef = useRef(false)
  const listeningRef = useRef(false)
  const interimRef = useRef('')
  const heardRef = useRef(false)
  const lastResultAtRef = useRef(0)
  const silenceTimer = useRef<number | null>(null)
  const restartTimer = useRef<number | null>(null)
  const startTimer = useRef<number | null>(null)

  const clearSilence = useCallback(() => {
    if (silenceTimer.current !== null) {
      window.clearTimeout(silenceTimer.current)
      silenceTimer.current = null
    }
  }, [])

  const armSilence = useCallback(
    (initial = false) => {
      clearSilence()
      const configured = optionsRef.current.silenceMs?.() ?? 2400
      const delay = initial ? Math.max(7000, configured * 3) : configured
      silenceTimer.current = window.setTimeout(() => {
        wantRef.current = false
        try {
          recognitionRef.current?.stop()
        } catch {
          /* ignorar */
        }
      }, delay)
    },
    [clearSilence],
  )

  useEffect(() => {
    const Constructor = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Constructor) return

    const recognition = new Constructor()
    recognition.lang = 'es-ES'
    recognition.continuous = true
    recognition.interimResults = true
    recognition.maxAlternatives = 1

    recognition.onstart = () => {
      listeningRef.current = true
      setListening(true)
      setError(null)
      armSilence(true)
      optionsRef.current.onStart?.()
    }

    recognition.onresult = (event) => {
      heardRef.current = true
      lastResultAtRef.current = Date.now()
      let pending = ''
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i]
        if (result.isFinal) {
          const text = result[0]?.transcript?.trim()
          if (text) optionsRef.current.onFinalChunk(text)
        } else {
          pending += result[0]?.transcript ?? ''
        }
      }
      interimRef.current = pending.trim()
      setInterim(interimRef.current)
      armSilence(false)
    }

    recognition.onerror = (event) => {
      if (event.error === 'aborted') return
      if (event.error === 'no-speech') {
        // Silencio prolongado sin hablar: damos la sesión por terminada.
        wantRef.current = false
        return
      }
      const message =
        ERROR_MESSAGES[event.error] ?? `Error de reconocimiento (${event.error}).`
      wantRef.current = false
      setError(message)
      optionsRef.current.onError?.(message)
    }

    recognition.onend = () => {
      listeningRef.current = false
      setListening(false)
      clearSilence()
      if (restartTimer.current !== null) {
        window.clearTimeout(restartTimer.current)
        restartTimer.current = null
      }

      if (wantRef.current) {
        // Si ya había hablado y el silencio supera el umbral, el corte es el
        // final natural del dictado: no reanudamos, dejamos que termine.
        const silence = optionsRef.current.silenceMs?.() ?? 2400
        const quietFor = heardRef.current
          ? Date.now() - lastResultAtRef.current
          : 0
        if (heardRef.current && quietFor >= silence) {
          wantRef.current = false
        } else {
          // El navegador ha cortado la sesión (p. ej. por tiempo): reanudamos.
          restartTimer.current = window.setTimeout(() => {
            try {
              recognition.start()
            } catch {
              wantRef.current = false
            }
          }, 250)
          return
        }
      }

      const tail = interimRef.current
      interimRef.current = ''
      setInterim('')
      if (tail) optionsRef.current.onFinalChunk(tail)
      optionsRef.current.onEnd?.()
    }

    recognitionRef.current = recognition
    return () => {
      wantRef.current = false
      clearSilence()
      if (restartTimer.current !== null) window.clearTimeout(restartTimer.current)
      if (startTimer.current !== null) window.clearTimeout(startTimer.current)
      try {
        recognition.abort()
      } catch {
        /* ignorar */
      }
      recognitionRef.current = null
    }
  }, [armSilence, clearSilence])

  const start = useCallback(() => {
    const recognition = recognitionRef.current
    if (!recognition) {
      setError('Este navegador no permite dictar por voz.')
      return false
    }
    if (wantRef.current || listeningRef.current) return true

    setError(null)
    interimRef.current = ''
    setInterim('')
    heardRef.current = false
    lastResultAtRef.current = 0
    wantRef.current = true
    try {
      recognition.start()
      return true
    } catch {
      // InvalidStateError: el motor aún se está cerrando. Reintentamos una vez.
      try {
        recognition.stop()
      } catch {
        /* ignorar */
      }
      if (startTimer.current !== null) window.clearTimeout(startTimer.current)
      startTimer.current = window.setTimeout(() => {
        try {
          recognition.start()
        } catch {
          wantRef.current = false
          setError('No se pudo iniciar el micrófono. Pulsa de nuevo.')
        }
      }, 350)
      return true
    }
  }, [])

  const stop = useCallback(() => {
    wantRef.current = false
    clearSilence()
    try {
      recognitionRef.current?.stop()
    } catch {
      /* ignorar */
    }
  }, [clearSilence])

  const clearError = useCallback(() => setError(null), [])

  return { supported, listening, interim, error, start, stop, clearError }
}
