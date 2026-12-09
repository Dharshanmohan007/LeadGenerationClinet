import { CheckCircle2, Eye, Handshake, Shield } from 'lucide-react';
import Button from '../common/Button';

const PILLARS = [
  {
    title: 'How MUKTIVA Differs from a Bank or Lender',
    description:
      'MUKTIVA is an enquiry and referral platform — not a bank, NBFC, or direct lender. We do not underwrite loans, disburse funds, or set interest rates; final credit decisions rest strictly with the relevant lending partner.',
    icon: Handshake,
  },
  {
    title: 'Who Can Submit a Loan Enquiry',
    description:
      'Salaried employees, self-employed professionals, and business owners across Indian cities seeking ₹1 lakh to ₹20 lakh can submit an enquiry — including applicants seeking CIBIL score guidance or options after a bank rejection.',
    icon: Shield,
  },
  {
    title: 'What Information We Collect & Why',
    description:
      'Your verified mobile, contact details, employment, income, existing EMI, and loan requirement help our team evaluate fit. Optional PAN entry unlocks only after a separate credit-bureau notice consent, and we never ask for bank passwords or PINs.',
    icon: Eye,
  },
];

export default function WhyChooseUs() {
  return (
    <section id="about-us" className="bg-[#F7FAFF] py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          {/* Left Narrative */}
          <div className="lg:col-span-6">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#1558D6] sm:text-sm">
              About MUKTIVA
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#102B68] sm:text-4xl">
              Financial Support, Made Clearer
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#52627E]">
              Exploring personal loan options in India should start with
              straightforward information. MUKTIVA organizes your loan enquiry in
              three clear intake steps plus verified mobile confirmation so you
              always know what happens next.
            </p>

            <ul className="mt-6 space-y-3">
              {[
                'Explicit separation between enquiry consent and credit bureau notice',
                'Supports ₹1 lakh to ₹20 lakh personal loan enquiries across India',
                'Official server-generated reference ID and live portal status tracking',
                'Direct support contact via hunchmind.contact@gmail.com (Mon – Sat)',
              ].map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-sm font-bold text-[#172B4D]"
                >
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#17852E]"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button to="/apply" variant="blue" size="md">
                Start Your Enquiry
              </Button>
              <Button to="/privacy-policy" variant="outline" size="md">
                Review Privacy Policy
              </Button>
            </div>
          </div>

          {/* Right Cards */}
          <div className="space-y-4 lg:col-span-6">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="flex items-start gap-4 rounded-[20px] border border-[#E7EDF6] bg-white p-5 shadow-[0_9px_26px_rgba(25,63,125,0.045)] sm:p-6"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#EDF5FF] text-[#1558D6]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-[#102B68]">
                      {pillar.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#52627E]">
                      {pillar.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
