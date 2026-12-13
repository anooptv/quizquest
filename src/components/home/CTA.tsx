import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react'
import Button from '@/components/ui/Button'
import Reveal from '@/components/ui/Reveal'

export default function CTA() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8 lg:pb-32">
      <Reveal>
        <div className="relative overflow-hidden rounded-[2rem] border border-brand-500/30 bg-brand-gradient px-6 py-16 text-center shadow-glow-brand sm:px-12 lg:py-20">
          {/* Decorative washes */}
          <div
            className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-white/15 blur-3xl"
            aria-hidden
          />
          <div
            className="absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-gold-400/25 blur-3xl"
            aria-hidden
          />

          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              Free during beta
            </span>

            <h2 className="mt-6 font-display text-3xl font-semibold leading-tight text-white sm:text-4xl lg:text-[2.75rem]">
              Ready to start the quest?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              Create your family account in under three minutes. Your first quest is waiting.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              <Button
                href="#"
                onClick={(e) => e.preventDefault()}
                variant="white"
                size="lg"
                className="w-full sm:w-auto"
              >
                <span className="hidden sm:inline">Create free account</span>
                <span className="sm:hidden">Start free</span>
                <ArrowRight className="h-5 w-5" aria-hidden />
              </Button>
              <Button
                to="/login"
                variant="glass"
                size="lg"
                className="w-full sm:w-auto"
              >
                I already have an account
              </Button>
            </div>

            <p className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-medium text-white/75">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" aria-hidden />
                No credit card
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" aria-hidden />
                Ad-free &amp; kid-safe
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" aria-hidden />
                Parent-approved
              </span>
            </p>
          </div>
        </div>
      </Reveal>
    </div>
  )
}
