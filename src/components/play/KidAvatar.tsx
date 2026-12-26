import { cn } from '@/lib/utils'

/**
 * Code-drawn SVG kid avatar (DESIGN §2.2). Reads the flat `avatar_config`
 * JSON the parent/kid manage:
 *   bodyColor  — hex fill for the character
 *   outfitColor— hex fill for the shirt band
 *   hat        — none | cap | crown | headphones | bow
 *   face       — smile | wink | cool | grin | sleepy
 *
 * Children created before Phase 2c only have an emoji avatar — those render
 * as a tinted emoji badge instead, so nothing existing breaks.
 */

const HEX_RE = /^#[0-9a-fA-F]{6}$/

const DEFAULTS = {
  bodyColor: '#7C5CFF',
  outfitColor: '#FFD166',
  hat: 'none',
  face: 'smile',
} as const

const HATS = ['none', 'cap', 'crown', 'headphones', 'bow'] as const
const FACES = ['smile', 'wink', 'cool', 'grin', 'sleepy'] as const

export type KidHat = (typeof HATS)[number]
export type KidFace = (typeof FACES)[number]

export const AVATAR_HATS = HATS
export const AVATAR_FACES = FACES
export const AVATAR_BODY_COLORS = [
  '#7C5CFF',
  '#FF7A59',
  '#3ECF8E',
  '#4CC9F0',
  '#F72585',
  '#FFD166',
  '#9B5DE5',
  '#00B4D8',
]
export const AVATAR_OUTFIT_COLORS = [
  '#FFD166',
  '#7C5CFF',
  '#3ECF8E',
  '#FF7A59',
  '#F72585',
  '#4CC9F0',
  '#FFFFFF',
  '#243044',
]

function pick(config: Record<string, string> | undefined, key: string, fallback: string, hex: boolean): string {
  const raw = config?.[key]
  if (!raw) return fallback
  if (hex) return HEX_RE.test(raw) ? raw : fallback
  return raw
}

interface KidAvatarProps {
  config?: Record<string, string>
  /** Emoji fallback for legacy children with no avatar_config. */
  emoji?: string
  size?: number
  className?: string
  /** Idle bob animation (play home hero). */
  bob?: boolean
}

export default function KidAvatar({ config, emoji, size = 96, className, bob = false }: KidAvatarProps) {
  const hasConfig =
    Boolean(config) && Object.keys(config ?? {}).some((k) => ['bodyColor', 'outfitColor', 'hat', 'face'].includes(k))

  if (!hasConfig) {
    // Legacy emoji avatar — soft tinted circle, same vibe as <Avatar>.
    return (
      <span
        className={cn(
          'inline-flex select-none items-center justify-center rounded-full bg-brand-500/15 ring-4 ring-brand-500/25',
          className,
        )}
        style={{ width: size, height: size, fontSize: Math.round(size * 0.5) }}
        aria-hidden
      >
        {emoji ?? '🦊'}
      </span>
    )
  }

  const bodyColor = pick(config, 'bodyColor', DEFAULTS.bodyColor, true)
  const outfitColor = pick(config, 'outfitColor', DEFAULTS.outfitColor, true)
  const hat = pick(config, 'hat', DEFAULTS.hat, false) as KidHat
  const face = pick(config, 'face', DEFAULTS.face, false) as KidFace

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      role="img"
      aria-label="Your avatar"
      className={cn('select-none', bob && 'animate-[idle-bob_3s_ease-in-out_infinite_alternate]', className)}
    >
      {/* Ears */}
      <circle cx="24" cy="58" r="10" fill={bodyColor} />
      <circle cx="96" cy="58" r="10" fill={bodyColor} />

      {/* Head + body blob */}
      <rect x="14" y="24" width="92" height="84" rx="40" fill={bodyColor} />

      {/* Outfit band */}
      <path
        d="M18 86 Q60 74 102 86 L102 100 Q102 108 94 108 L26 108 Q18 108 18 100 Z"
        fill={outfitColor}
      />
      <rect x="14" y="84" width="92" height="6" fill="rgba(0,0,0,0.12)" />

      {/* Face */}
      {face === 'cool' ? (
        <>
          <rect x="34" y="52" width="52" height="12" rx="6" fill="#1B1F3B" />
          <rect x="56" y="56" width="8" height="3" fill="#1B1F3B" />
          <path d="M48 74 Q60 84 72 74" stroke="#1B1F3B" strokeWidth="4" strokeLinecap="round" fill="none" />
        </>
      ) : face === 'sleepy' ? (
        <>
          <path d="M38 58 Q45 64 52 58" stroke="#1B1F3B" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M68 58 Q75 64 82 58" stroke="#1B1F3B" strokeWidth="4" strokeLinecap="round" fill="none" />
          <ellipse cx="60" cy="78" rx="6" ry="5" fill="#1B1F3B" />
        </>
      ) : face === 'wink' ? (
        <>
          <circle cx="45" cy="58" r="5" fill="#1B1F3B" />
          <path d="M66 58 Q73 52 80 58" stroke="#1B1F3B" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M46 74 Q60 86 74 74" stroke="#1B1F3B" strokeWidth="4" strokeLinecap="round" fill="none" />
        </>
      ) : face === 'grin' ? (
        <>
          <circle cx="45" cy="57" r="5" fill="#1B1F3B" />
          <circle cx="75" cy="57" r="5" fill="#1B1F3B" />
          <path d="M42 72 Q60 92 78 72 Z" fill="#1B1F3B" />
          <path d="M46 74 Q60 84 74 74" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <circle cx="45" cy="57" r="5" fill="#1B1F3B" />
          <circle cx="75" cy="57" r="5" fill="#1B1F3B" />
          <path d="M46 74 Q60 86 74 74" stroke="#1B1F3B" strokeWidth="4" strokeLinecap="round" fill="none" />
        </>
      )}

      {/* Cheeks */}
      <circle cx="34" cy="70" r="5" fill="rgba(255,255,255,0.35)" />
      <circle cx="86" cy="70" r="5" fill="rgba(255,255,255,0.35)" />

      {/* Hats */}
      {hat === 'cap' && (
        <>
          <path d="M28 40 Q60 8 92 40 L92 46 L28 46 Z" fill="#FF7A59" />
          <rect x="70" y="42" width="38" height="8" rx="4" fill="#E85D3B" />
          <circle cx="60" cy="16" r="5" fill="#E85D3B" />
        </>
      )}
      {hat === 'crown' && (
        <path
          d="M30 44 L34 18 L48 32 L60 12 L72 32 L86 18 L90 44 Z"
          fill="#FFD166"
          stroke="#E8A838"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      )}
      {hat === 'headphones' && (
        <>
          <path d="M26 56 Q60 14 94 56" stroke="#243044" strokeWidth="7" fill="none" strokeLinecap="round" />
          <rect x="16" y="50" width="16" height="24" rx="8" fill="#243044" />
          <rect x="88" y="50" width="16" height="24" rx="8" fill="#243044" />
          <rect x="20" y="55" width="8" height="14" rx="4" fill="#4CC9F0" />
          <rect x="92" y="55" width="8" height="14" rx="4" fill="#4CC9F0" />
        </>
      )}
      {hat === 'bow' && (
        <>
          <path d="M60 30 L38 16 L38 44 Z" fill="#F72585" />
          <path d="M60 30 L82 16 L82 44 Z" fill="#F72585" />
          <circle cx="60" cy="30" r="7" fill="#FF7A59" />
        </>
      )}
    </svg>
  )
}
