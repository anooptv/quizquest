import { Compass, Home, LogIn } from 'lucide-react'
import Logo from '@/components/Logo'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'

export default function NotFoundPage() {
  return (
    <main id="main" className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-5 py-16 text-center">
      {/* Backdrop */}
      <div className="absolute inset-0 -z-30 bg-aurora" aria-hidden />
      <div className="absolute inset-0 -z-20 bg-grid" aria-hidden />
      <div
        className="absolute -top-32 left-1/2 -z-10 h-96 w-96 -translate-x-1/2 rounded-full bg-brand-gradient opacity-25 blur-[110px]"
        aria-hidden
      />

      <Logo size="lg" />

      <Badge tone="brand" className="mt-8" icon={<Compass className="h-3.5 w-3.5" aria-hidden />}>
        Error 404
      </Badge>

      <h1 className="mt-5 font-display text-5xl font-semibold tracking-tight text-fg sm:text-6xl">
        This quest <span className="text-gradient">doesn’t exist</span>
      </h1>
      <p className="mt-4 max-w-md text-base leading-relaxed text-muted">
        The trail went cold here. Head back to the quest board and pick a new path.
      </p>

      <div className="mt-9 flex flex-col gap-3 sm:flex-row">
        <Button to="/" size="lg">
          <Home className="h-[18px] w-[18px]" aria-hidden />
          Back to home
        </Button>
        <Button to="/login" variant="secondary" size="lg">
          <LogIn className="h-[18px] w-[18px]" aria-hidden />
          Log in
        </Button>
      </div>
    </main>
  )
}
