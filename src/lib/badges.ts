/**
 * Badge catalogue shared by the badge shelf (Phase 2c) and the game engine
 * (Phase 2d). KEYS MUST MATCH `server/play/engine.ts` `awardBadges()` — the
 * server writes exactly these keys into `child_badges`.
 *
 * v1 keys per DESIGN §2.4: first_quiz, perfect_score, streak_3, speed_demon,
 * theme_master, century.
 */

export interface BadgeDef {
  key: string
  name: string
  description: string
  emoji: string
}

export const BADGES: BadgeDef[] = [
  { key: 'first_quiz', name: 'First quest', description: 'Finish your first quiz', emoji: '🎈' },
  { key: 'perfect_score', name: 'Perfect!', description: 'Get every question right', emoji: '💎' },
  { key: 'speed_demon', name: 'Speed demon', description: 'Finish a timed quiz with time to spare', emoji: '⚡' },
  { key: 'streak_3', name: 'On fire', description: 'Play 3 days in a row', emoji: '🔥' },
  { key: 'theme_master', name: 'Theme master', description: 'Play a quiz from every theme', emoji: '👑' },
  { key: 'century', name: 'Century club', description: 'Answer 100 questions in total', emoji: '💯' },
  { key: 'story_starter', name: 'Story starter', description: 'Write your first story', emoji: '✍️' },
]

export const BADGE_BY_KEY = new Map(BADGES.map((b) => [b.key, b]))
