/**
 * Badge catalogue shared by the badge shelf (Phase 2c) and the game engine
 * (Phase 2d awards `key`s from this list — keep the two in sync).
 */

export interface BadgeDef {
  key: string
  name: string
  description: string
  emoji: string
}

export const BADGES: BadgeDef[] = [
  { key: 'first_game', name: 'First steps', description: 'Finish your first quiz', emoji: '🎈' },
  { key: 'perfect_score', name: 'Perfect!', description: 'Get every question right', emoji: '💎' },
  { key: 'sharp_shooter', name: 'Sharp shooter', description: 'Score 90% or higher', emoji: '🎯' },
  { key: 'speed_demon', name: 'Speed demon', description: 'Finish a quiz with time to spare', emoji: '⚡' },
  { key: 'night_owl', name: 'Night owl', description: 'Finish a quiz after bedtime', emoji: '🦉' },
  { key: 'streak_3', name: 'On fire', description: 'Play 3 days in a row', emoji: '🔥' },
  { key: 'streak_7', name: 'Unstoppable', description: 'Play 7 days in a row', emoji: '🌋' },
  { key: 'quiz_master', name: 'Quiz master', description: 'Pass 5 different quizzes', emoji: '👑' },
]

export const BADGE_BY_KEY = new Map(BADGES.map((b) => [b.key, b]))
