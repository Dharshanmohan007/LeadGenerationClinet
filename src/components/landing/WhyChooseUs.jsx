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
      'Salaried employees and self-employed professionals or business owners across Indian cities seeking ₹1 lakh to ₹20 lakh can submit an enquiry — including applicants seeking CIBIL score guidance or options after a bank rejection.',
    icon: Shield,
  },
  {
    title: 'What Information We Collect & Why',
    description:
      'Your name, mobile number, city, employment, monthly income, existing EMI, and loan purpose help our team or partner understand your requirement before reaching out — without asking for PAN, Aadhaar, or bank credentials upfront.',
    icon: Eye,
  },
];

export default function WhyChooseUs() {
  return (
    <section id="about-us" className="bg-lf-bg py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          {/* Left Narrative */}
          <div className="lg:col-span-6">
            <p className="text-xs font-extrabold uppercase tracking-wider text-lf-green-dark sm:text-sm">
              About Us &amp; Why Choose MUKTIVA
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-lf-navy sm:text-4xl">
              Built Around Trust, Clarity, and Respect for Your Time
            </h2>
            <p className="mt-4 text-base leading-relaxed text-lf-muted">
              Exploring personal loan options in India should start with
              straightforward information. MUKTIVA captures your borrowing
              requirement in three clean steps so our support desk or a relevant
              lending partner can discuss potential options with you directly.
            </p>

            <ul className="mt-6 space-y-3">
              {[
                'Clear separation between initial enquiry and lender verification',
                'Supports ₹1 lakh to ₹20 lakh personal loan enquiries across India',
                'Official server-generated reference ID immediately after submission',
                'Direct support contact via hunchmind.contact@gmail.com (Mon – Sat)',
              ].map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-sm font-semibold text-lf-ink"
                >
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-lf-green-dark"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button to="/apply" variant="secondary" size="md">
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
                  className="flex items-start gap-4 rounded-[15px] border border-lf-line bg-white p-5 sm:p-6"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lf-green-soft text-lf-green-dark">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-lf-navy">
                      {pillar.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-lf-muted">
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
