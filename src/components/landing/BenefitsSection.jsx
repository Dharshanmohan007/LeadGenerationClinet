import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  Building2,
  Compass,
  Home,
  Layers,
  Wallet,
} from 'lucide-react';

const SOLUTIONS = [
  {
    title: 'Personal Loan',
    productParam: 'Personal Loan',
    description:
      'Explore personal loan options in India for ₹1 lakh to ₹20 lakh based on your declared income, employment, and lender criteria.',
    cta: 'Explore & apply',
    icon: Wallet,
  },
  {
    title: 'Loan Transfer',
    productParam: 'Loan Transfer',
    description:
      'Review whether transferring an existing personal obligation may suit your repayment structure with lending partner evaluation.',
    cta: 'Explore & apply',
    icon: ArrowLeftRight,
  },
  {
    title: 'Debt Consolidation',
    productParam: 'Debt Consolidation',
    description:
      'Share your existing EMIs and commitments for a structured review of debt consolidation enquiry pathways.',
    cta: 'Explore & apply',
    icon: Layers,
  },
  {
    title: 'Business Loan',
    productParam: 'Business Loan',
    description:
      'Submit requirements for self-employed or business financing options tailored to your operational profile.',
    cta: 'Explore & apply',
    icon: Building2,
  },
  {
    title: 'Property Loan',
    productParam: 'Property Loan',
    description:
      'Discuss property-backed loan enquiry options clearly with the support desk and relevant partners.',
    cta: 'Explore & apply',
    icon: Home,
  },
  {
    title: 'CIBIL & Post-Rejection Guidance',
    productParam: 'Personal Loan',
    description:
      'Get practical guidance on CIBIL readiness or exploring structured options after a bank rejection before re-applying.',
    cta: 'Request guidance',
    icon: Compass,
  },
];

export default function BenefitsSection() {
  return (
    <section id="solutions" className="bg-[#F7FAFF] py-16 sm:py-20">
      <div id="benefits" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#1558D6] sm:text-sm">
            Loan Solutions &amp; Benefits
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#102B68] sm:text-4xl">
            Our Loan Solutions
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#52627E]">
            Explore the support you need. Final offers, interest rates, and
            approval decisions are determined independently by the lending partner.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SOLUTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="group flex flex-col justify-between rounded-[20px] border border-[#E7EDF6] bg-white p-6 shadow-[0_9px_26px_rgba(25,63,125,0.045)] transition-all duration-200 hover:-translate-y-1 hover:border-[#C9DCFF] hover:shadow-[0_16px_34px_rgba(25,63,125,0.09)]"
              >
                <div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#EDF5FF] text-[#1558D6] transition-colors group-hover:bg-[#1558D6] group-hover:text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-lg font-extrabold text-[#102B68]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#52627E]">
                    {item.description}
                  </p>
                </div>
                <div className="mt-5 pt-2">
                  <Link
                    to={`/apply?product=${encodeURIComponent(item.productParam)}`}
                    className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#1558D6] transition-colors hover:text-[#102B68]"
                  >
                    <span>{item.cta}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        {/* Summary Strip & Non-Lender Clarification */}
        {/* <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#E7EDF6] bg-white p-4 text-center shadow-[0_9px_26px_rgba(25,63,125,0.04)]">
            <strong className="block text-lg font-extrabold text-[#102B68]">
              3 steps + verification
            </strong>
            <span className="text-xs text-[#52627E] sm:text-sm">
              Structured intake with OTP verification
            </span>
          </div>
          <div className="rounded-2xl border border-[#E5EDF7] bg-white p-4 text-center shadow-[0_4px_14px_rgba(27,67,130,0.035)]">
            <strong className="tabular-nums block text-lg font-extrabold text-[#102B68]">
              ₹1L–₹20L*
            </strong>
            <span className="text-xs text-[#52627E] sm:text-sm">
              Personal loan enquiry range
            </span>
          </div>
          <div className="rounded-2xl border border-[#E5EDF7] bg-white p-4 text-center shadow-[0_4px_14px_rgba(27,67,130,0.035)]">
            <strong className="block text-lg font-extrabold text-[#17852E]">
              Consent-First
            </strong>
            <span className="text-xs text-[#52627E] sm:text-sm">
              Separate bureau &amp; enquiry permissions
            </span>
          </div>
        </div> */}
      </div>
    </section>
  );
}
