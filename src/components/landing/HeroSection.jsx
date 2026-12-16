import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  Building2,
  Check,
  Heart,
  Layers,
  Lock,
  Play,
  Wallet,
} from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import Button from '../common/Button';

const HERO_SERVICE_CHIPS = [
  { label: 'Personal Loan', icon: Wallet },
  { label: 'Loan Transfer', icon: ArrowLeftRight },
  { label: 'Debt Consolidation', icon: Layers },
  { label: 'Business & Property Loan', icon: Building2 },
];

export default function HeroSection() {
  function scrollToHowItWorks() {
    const el = document.getElementById('how-it-works');
    if (el) {
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      el.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  }

  return (
    <section
      id="home"
      className="hero-surface-bg relative overflow-hidden pb-10 pt-8 sm:pb-14 sm:pt-10 lg:pt-12"
    >
      {/* Subtle soft-blue bottom wave arch */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-12 hidden h-56 w-[640px] -rotate-6 rounded-t-full bg-[#DCEEFF]/90 md:block"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Left Copy — exact layout and copy per Image 1 */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E2EDFB] bg-white px-4 py-1.5 text-xs font-bold text-[#334B7B] shadow-[0_5px_18px_rgba(35,77,145,0.055)] sm:text-[13px]">
              <Heart className="h-3.5 w-3.5 text-[#5D74A3]" aria-hidden="true" />
              <span>Trusted Financial Partner</span>
            </div>

            <h1 className="mt-5 text-[36px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#102B68] sm:text-[48px] lg:text-[56px]">
              Get Personal Loan
              <br />
              Up to{' '}
              <span className="mt-1 inline-block rounded-xl bg-[#FFD12F] px-3.5 py-0.5 text-[#102B68]">
                ₹5–10 LAKH
              </span>
              <br />
              in Just Minutes
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#52627E] sm:text-base">
              Simple digital application. Clear guidance. Support through your
              loan journey.
            </p>

            {/* Rate Highlight with yellow vertical rule */}
            <div className="mt-5 border-l-4 border-[#FFD12F] pl-4">
              <p className="text-xs font-bold text-[#20345E] sm:text-sm">
                Interest starting at just
              </p>
              <strong className="tabular-nums mt-0.5 block text-3xl font-extrabold tracking-tight text-[#1558D6] sm:text-[38px] sm:leading-[1.12]">
                10.09%*
              </strong>
            </div>

            {/* Two Primary/Secondary CTAs */}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Button to="/apply" size="lg">
                Apply Now
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={scrollToHowItWorks}
              >
                <Play className="h-3.5 w-3.5 text-[#18336D]" aria-hidden="true" />
                How It Works
              </Button>
            </div>

            <p className="mt-5 flex items-center gap-2.5 text-xs font-medium text-[#52627E] sm:text-sm">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-[#20BD62] shadow-[0_0_8px_rgba(32,189,98,0.65)]"
              />
              <span>
                Your information is handled securely and only used for stated
                purposes.
              </span>
            </p>
          </div>

          {/* Right Mobile Mockup + Yellow Circle + Separated Service Chips matching Image 1 */}
          <div className="relative flex justify-center lg:col-span-6 lg:justify-end">
            <div className="relative flex w-full flex-col items-center sm:w-auto">
              {/* Large Yellow Circle extending above phone top bezel and framing right service cards */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1 h-[304px] w-[304px] -translate-x-1/2 rounded-full bg-[#FFCF28] opacity-95 sm:left-auto sm:right-[-18px] sm:top-0 sm:h-[416px] sm:w-[416px] sm:translate-x-0"
              />

              {/* Phone + Cards row offset downward inside stage so yellow circle rises above phone & phone extends below circle */}
              <div className="relative z-10 flex w-full flex-col items-center pt-7 sm:w-auto sm:flex-row sm:items-center sm:gap-10 sm:pt-[70px] lg:gap-10 xl:gap-14">
                {/* Sleek White Phone Mockup matching Image 1 proportions */}
                <div className="relative z-10 flex h-[354px] w-[208px] shrink-0 flex-col items-center rounded-[34px] border-[5px] border-[#1A202C] bg-white px-4 pb-5 pt-9 text-center shadow-[0_22px_50px_rgba(20,50,100,0.18)] sm:h-[400px] sm:w-[228px] sm:rounded-[38px] sm:border-[6px] sm:pt-10">
                  {/* Top Phone Notch */}
                  <div
                    aria-hidden="true"
                    className="absolute left-1/2 top-1.5 h-3.5 w-[76px] -translate-x-1/2 rounded-b-xl bg-[#151B25]"
                  />

                  <div className="mb-6 mt-1 flex justify-center sm:mb-7">
                    <BrandLogo size="sm" surface="light" showTagline={false} />
                  </div>

                  {/* Crisp white-center emerald ring checkmark matching Image 1 */}
                  <div className="mb-4 flex h-[70px] w-[70px] items-center justify-center rounded-full border-[5px] border-[#22C55E] bg-white text-[#22C55E] sm:h-[76px] sm:w-[76px]">
                    <Check className="h-8 w-8 stroke-[2.25] sm:h-9 sm:w-9" aria-hidden="true" />
                  </div>

                  <h2 className="text-[20px] font-extrabold leading-[1.18] text-[#102B68] sm:text-[21px]">
                    Application
                    <br />
                    Journey
                  </h2>

                  <Link
                    to="/customer/login"
                    className="mt-auto block w-full rounded-xl bg-[#EAF4FF] px-3 py-2.5 text-xs font-extrabold text-[#1558D6] transition-colors hover:bg-[#DCEEFF]"
                  >
                    Track your application
                  </Link>
                </div>

                {/* Service Chips separated cleanly to the right of phone */}
                <div className="relative z-20 mt-5 grid w-full grid-cols-2 gap-2.5 sm:mt-0 sm:flex sm:w-[208px] sm:flex-col sm:gap-3.5">
                  {HERO_SERVICE_CHIPS.map((chip) => {
                    const Icon = chip.icon;
                    return (
                      <div
                        key={chip.label}
                        className="flex min-h-[54px] items-center gap-3 rounded-2xl border border-[#EDF2FA] bg-white px-3.5 py-2.5 text-xs font-extrabold text-[#102B68] shadow-[0_10px_24px_rgba(26,66,130,0.09)] sm:px-4 sm:py-3 sm:text-[13px]"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EDF5FF] text-[#1558D6]">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="leading-snug">{chip.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4-column Trustbar matching Image 1 bottom strip */}
        <div className="mt-9 grid grid-cols-2 gap-4 rounded-[22px] border border-[#EDF2FA] bg-white px-5 py-5 shadow-[0_12px_28px_rgba(27,67,130,0.065)] lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-[#E6EDF7]">
          <div className="px-3 text-center">
            <strong className="tabular-nums block text-xl font-extrabold text-[#1558D6] sm:text-[22px]">
              100%
            </strong>
            <span className="mt-0.5 block text-xs font-bold text-[#102B68] sm:text-sm">
              Digital Process
            </span>
          </div>
          <div className="border-l border-[#E6EDF7] px-3 text-center lg:border-l-0">
            <strong className="inline-flex items-center justify-center gap-1 text-xl font-extrabold text-[#1558D6] sm:text-[22px]">
              <Check className="h-5 w-5 stroke-[2.75]" aria-hidden="true" />
            </strong>
            <span className="mt-0.5 block text-xs font-bold text-[#102B68] sm:text-sm">
              Guided Application
            </span>
          </div>
          <div className="border-t border-[#E6EDF7] px-3 pt-3 text-center lg:border-t-0 lg:pt-0">
            <strong className="tabular-nums block text-xl font-extrabold text-[#1558D6] sm:text-[22px]">
              24/7
            </strong>
            <span className="mt-0.5 block text-xs font-bold text-[#102B68] sm:text-sm">
              Application Access
            </span>
          </div>
          <div className="border-l border-t border-[#E6EDF7] px-3 pt-3 text-center lg:border-l-0 lg:border-t-0 lg:pt-0">
            <strong className="inline-flex items-center justify-center gap-1.5 text-xl font-extrabold text-[#1558D6] sm:text-[22px]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </strong>
            <span className="mt-0.5 block text-xs font-bold text-[#102B68] sm:text-sm">
              Secure Document Handling
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
