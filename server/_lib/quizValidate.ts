import { str } from './validate.js'

/** Hard cap per quiz — keeps a single request body reasonable. */
export const MAX_QUIZ_QUESTIONS = 500

export interface QuizQuestionInput {
  question: string
  choices: string[]
  answerIndex: number
  points: number
  timeSec: number | null
}

/** Validates one question coming from the editor UI or a CSV import. */
export function validateQuestion(raw: unknown): { error?: string; value?: QuizQuestionInput } {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : null
  if (!obj) return { error: 'Invalid question.' }

  const question = str(obj.question)
  if (question.length < 1 || question.length > 1000) {
    return { error: 'Question text must be 1-1000 characters.' }
  }

  const rawChoices = Array.isArray(obj.choices) ? obj.choices : []
  const choices = rawChoices.map((c) => str(c))
  if (choices.length < 2 || choices.length > 8) {
    return { error: 'Each question needs 2-8 answer choices.' }
  }
  if (choices.some((c) => c.length === 0)) return { error: 'Answer choices cannot be empty.' }
  if (choices.some((c) => c.length > 300)) {
    return { error: 'Answer choices must be 300 characters or fewer.' }
  }

  const answerIndex = typeof obj.answerIndex === 'number' ? obj.answerIndex : NaN
  if (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex >= choices.length) {
    return { error: 'Pick a correct answer among the choices.' }
  }

  let points = 10
  if (obj.points !== undefined && obj.points !== null && obj.points !== '') {
    const p = Number(obj.points)
    if (!Number.isInteger(p) || p < 1 || p > 100) return { error: 'Points must be 1-100.' }
    points = p
  }

  let timeSec: number | null = null
  if (obj.timeSec !== undefined && obj.timeSec !== null && obj.timeSec !== '') {
    const t = Number(obj.timeSec)
    if (!Number.isInteger(t) || t < 1 || t > 3600) {
      return { error: 'Per-question time must be 1-3600 seconds.' }
    }
    timeSec = t
  }

  return { value: { question, choices, answerIndex, points, timeSec } }
}

export interface QuizSettingsInput {
  title: string
  description: string
  timeLimitSec: number
  shuffleQuestions: boolean
  shuffleChoices: boolean
  passPercent: number
  allowRetake: boolean
  status: 'draft' | 'published' | 'archived'
}

const STATUSES = ['draft', 'published', 'archived'] as const

/**
 * Validates quiz settings. `partial` mode (PATCH) validates only the keys
 * present and returns just those; full mode requires a title.
 */
export function validateSettings(
  raw: Record<string, unknown>,
  partial: boolean,
): { error?: string; value?: Partial<QuizSettingsInput> } {
  const out: Partial<QuizSettingsInput> = {}

  if (raw.title !== undefined || !partial) {
    const title = str(raw.title)
    if (title.length < 1 || title.length > 120) {
      return { error: 'Give the quiz a title between 1 and 120 characters.' }
    }
    out.title = title
  }
  if (raw.description !== undefined || !partial) {
    const description = str(raw.description)
    if (description.length > 500) return { error: 'Description must be 500 characters or fewer.' }
    out.description = description
  }
  if (raw.timeLimitSec !== undefined || !partial) {
    const t = Number(partial ? raw.timeLimitSec : (raw.timeLimitSec ?? 0))
    if (!Number.isInteger(t) || t < 0 || t > 7200) {
      return { error: 'Time limit must be 0-7200 seconds (0 = untimed).' }
    }
    out.timeLimitSec = t
  }
  if (raw.shuffleQuestions !== undefined || !partial) {
    out.shuffleQuestions = Boolean(raw.shuffleQuestions ?? false)
  }
  if (raw.shuffleChoices !== undefined || !partial) {
    out.shuffleChoices = Boolean(raw.shuffleChoices ?? false)
  }
  if (raw.passPercent !== undefined || !partial) {
    const p = Number(partial ? raw.passPercent : (raw.passPercent ?? 60))
    if (!Number.isInteger(p) || p < 0 || p > 100) {
      return { error: 'Pass mark must be 0-100 percent.' }
    }
    out.passPercent = p
  }
  if (raw.allowRetake !== undefined || !partial) {
    out.allowRetake = Boolean(raw.allowRetake ?? true)
  }
  if (raw.status !== undefined) {
    const status = str(raw.status)
    if (!(STATUSES as readonly string[]).includes(status)) {
      return { error: 'Status must be draft, published or archived.' }
    }
    out.status = status as QuizSettingsInput['status']
  } else if (!partial) {
    out.status = 'draft'
  }

  return { value: out }
}
