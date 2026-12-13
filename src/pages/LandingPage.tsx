import Hero from '@/components/home/Hero'
import StatsStrip from '@/components/home/StatsStrip'
import Features from '@/components/home/Features'
import HowItWorks from '@/components/home/HowItWorks'
import ForParents from '@/components/home/ForParents'
import About from '@/components/home/About'
import Pricing from '@/components/home/Pricing'
import CTA from '@/components/home/CTA'

/**
 * Landing page — sections carry the ids used by the navbar anchors:
 * #home, #about, #features, #pricing
 */
export default function LandingPage() {
  return (
    <>
      <Hero />
      <StatsStrip />
      <Features />
      <HowItWorks />
      <ForParents />
      <About />
      <Pricing />
      <CTA />
    </>
  )
}
