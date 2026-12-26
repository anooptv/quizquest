import { useCallback, useEffect, useState } from 'react'
import { Check, Lock, RotateCcw, Save } from 'lucide-react'
import KidAvatar, {
  AVATAR_BODY_COLORS,
  AVATAR_FACES,
  AVATAR_HATS,
  AVATAR_OUTFIT_COLORS,
} from '@/components/play/KidAvatar'
import PlayShell from '@/components/play/PlayShell'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Notice from '@/components/ui/Notice'
import { ApiError, playApi } from '@/lib/api'
import { useChildAuth } from '@/lib/childAuth'
import { cn } from '@/lib/utils'

const DEFAULT_CONFIG: Record<string, string> = {
  bodyColor: '#7C5CFF',
  outfitColor: '#FFD166',
  hat: 'none',
  face: 'smile',
}

const HAT_LABELS: Record<string, string> = {
  none: 'Bare head',
  cap: 'Cap',
  crown: 'Crown',
  headphones: 'Headphones',
  bow: 'Bow',
}

const FACE_LABELS: Record<string, string> = {
  smile: 'Smile',
  wink: 'Wink',
  cool: 'Cool',
  grin: 'Grin',
  sleepy: 'Sleepy',
}

function Swatch({
  color,
  selected,
  onSelect,
  label,
}: {
  color: string
  selected: boolean
  onSelect: () => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={label}
      aria-pressed={selected}
      className={cn(
        'h-10 w-10 rounded-full border-2 transition-transform hover:scale-110',
        selected ? 'border-fg shadow-[0_0_0_3px_rgba(255,255,255,0.25)]' : 'border-line',
      )}
      style={{ backgroundColor: color }}
    >
      {selected && <Check className="mx-auto h-4 w-4 text-white drop-shadow" aria-hidden />}
    </button>
  )
}

export default function AvatarPage() {
  const { child, updateChild } = useChildAuth()
  const editable = child?.avatarEditable ?? false

  const [config, setConfig] = useState<Record<string, string>>(DEFAULT_CONFIG)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Seed the editor from the saved config whenever the profile loads.
  useEffect(() => {
    if (!child) return
    setConfig({ ...DEFAULT_CONFIG, ...child.avatarConfig })
  }, [child])

  const set = (key: string, value: string) => {
    setConfig((prev) => ({ ...prev, [key]: value }))
    setSaved(false)
    setError(null)
  }

  const save = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      const { avatarConfig } = await playApi.saveAvatar(config)
      if (child) updateChild({ ...child, avatarConfig })
      setConfig({ ...DEFAULT_CONFIG, ...avatarConfig })
      setSaved(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save your avatar.')
    } finally {
      setBusy(false)
    }
  }, [config, child, updateChild])

  return (
    <PlayShell
      title="My avatar"
      subtitle="Make your character yours"
      stats={[
        { label: '⚡', value: `${child?.xp ?? 0} XP` },
        { label: '🪙', value: `${child?.coins ?? 0}` },
      ]}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Preview */}
        <Card className="flex flex-col items-center gap-4 lg:sticky lg:top-24 lg:self-start">
          <div className="relative rounded-3xl border border-line bg-gradient-to-b from-raised to-bg p-6">
            <KidAvatar config={config} emoji={child?.avatar} size={160} bob />
          </div>
          <div className="text-center">
            <p className="font-display text-lg font-bold text-fg">{child?.name}</p>
            <p className="text-sm text-muted">Level {Math.floor((child?.xp ?? 0) / 200) + 1}</p>
          </div>
          {saved && (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-mint-300">
              <Check className="h-4 w-4" aria-hidden />
              Saved!
            </span>
          )}
        </Card>

        {/* Editor */}
        <div className="space-y-6 lg:col-span-2">
          {!editable && (
            <Notice tone="warning">
              <Lock className="mr-1.5 inline h-4 w-4" aria-hidden />
              Your parent has locked avatar editing — ask them to unlock it if you want to change
              things.
            </Notice>
          )}

          {error && (
            <Notice tone="warning" className="border-danger-500/40 bg-danger-500/10 text-danger-300">
              {error}
            </Notice>
          )}

          <fieldset disabled={!editable} className={cn('space-y-6', !editable && 'opacity-60')}>
            <Card>
              <legend className="font-display text-base font-semibold text-fg">Body colour</legend>
              <div className="mt-3 flex flex-wrap gap-3">
                {AVATAR_BODY_COLORS.map((color) => (
                  <Swatch
                    key={color}
                    color={color}
                    label={`Body colour ${color}`}
                    selected={config.bodyColor === color}
                    onSelect={() => set('bodyColor', color)}
                  />
                ))}
              </div>
            </Card>

            <Card>
              <legend className="font-display text-base font-semibold text-fg">Outfit colour</legend>
              <div className="mt-3 flex flex-wrap gap-3">
                {AVATAR_OUTFIT_COLORS.map((color) => (
                  <Swatch
                    key={color}
                    color={color}
                    label={`Outfit colour ${color}`}
                    selected={config.outfitColor === color}
                    onSelect={() => set('outfitColor', color)}
                  />
                ))}
              </div>
            </Card>

            <Card>
              <legend className="font-display text-base font-semibold text-fg">Hat</legend>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {AVATAR_HATS.map((hat) => (
                  <button
                    key={hat}
                    type="button"
                    onClick={() => set('hat', hat)}
                    aria-pressed={config.hat === hat}
                    className={cn(
                      'rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors',
                      config.hat === hat
                        ? 'border-brand-500/60 bg-brand-500/15 text-brand-200'
                        : 'border-line bg-raised text-muted hover:border-brand-500/30 hover:text-fg',
                    )}
                  >
                    {HAT_LABELS[hat] ?? hat}
                  </button>
                ))}
              </div>
            </Card>

            <Card>
              <legend className="font-display text-base font-semibold text-fg">Face</legend>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {AVATAR_FACES.map((face) => (
                  <button
                    key={face}
                    type="button"
                    onClick={() => set('face', face)}
                    aria-pressed={config.face === face}
                    className={cn(
                      'rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors',
                      config.face === face
                        ? 'border-brand-500/60 bg-brand-500/15 text-brand-200'
                        : 'border-line bg-raised text-muted hover:border-brand-500/30 hover:text-fg',
                    )}
                  >
                    {FACE_LABELS[face] ?? face}
                  </button>
                ))}
              </div>
            </Card>

            <div className="flex flex-wrap gap-3">
              <Button onClick={() => void save()} disabled={busy}>
                <Save className="h-4 w-4" aria-hidden />
                {busy ? 'Saving…' : 'Save my avatar'}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setConfig(DEFAULT_CONFIG)
                  setSaved(false)
                }}
              >
                <RotateCcw className="h-4 w-4" aria-hidden />
                Reset to default
              </Button>
            </div>
          </fieldset>

          <p className="text-xs text-subtle">
            Tip: your parent can lock avatar editing from{' '}
            <span className="font-semibold text-muted">My learners</span> if things get too wild.
          </p>
        </div>
      </div>
    </PlayShell>
  )
}
