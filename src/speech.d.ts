// Tipos del reconocimiento de voz del navegador (Web Speech API).
// Se declaran con prefijo SR para no chocar con los tipos de lib.dom.

interface SRAlternative {
  readonly transcript: string
  readonly confidence: number
}

interface SRResult {
  readonly isFinal: boolean
  readonly length: number
  item(index: number): SRAlternative
  [index: number]: SRAlternative
}

interface SRResultList {
  readonly length: number
  item(index: number): SRResult
  [index: number]: SRResult
}

interface SREvent extends Event {
  readonly resultIndex: number
  readonly results: SRResultList
}

interface SRErrorEvent extends Event {
  readonly error: string
  readonly message: string
}

interface SRRecognition extends EventTarget {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  start(): void
  stop(): void
  abort(): void
  onstart: ((ev: Event) => void) | null
  onend: ((ev: Event) => void) | null
  onerror: ((ev: SRErrorEvent) => void) | null
  onresult: ((ev: SREvent) => void) | null
}

interface SRConstructor {
  new (): SRRecognition
}

interface Window {
  SpeechRecognition?: SRConstructor
  webkitSpeechRecognition?: SRConstructor
}
