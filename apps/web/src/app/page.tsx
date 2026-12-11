import { getDictionary } from '@/i18n';
import { LandingNavbar } from '@/components/landing/navbar';
import { Hero } from '@/components/landing/hero';
import { Features, Roadmap, Gamification, Faq } from '@/components/landing/sections';
import { AiDemo } from '@/components/landing/ai-demo';
import { Pricing } from '@/components/landing/pricing';
import { FinalCta, Footer } from '@/components/landing/footer';

/**
 * Public landing page. Works without the API (no data fetching), so it can be
 * deployed on Vercel on its own. Testimonials/mentors/statistics are added once
 * real data is provided — no invented numbers.
 */
export default async function Home() {
  const { t } = await getDictionary();
  return (
    <>
      <LandingNavbar />
      <main id="main">
        <Hero />
        <Features t={t} />
        <Roadmap t={t} />
        <AiDemo />
        <Gamification t={t} />
        <Pricing />
        <Faq t={t} />
        <FinalCta t={t} />
      </main>
      <Footer t={t} />
    </>
  );
}
