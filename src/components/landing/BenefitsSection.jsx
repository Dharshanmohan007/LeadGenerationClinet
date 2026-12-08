import {
  Briefcase,
  FileCheck2,
  IndianRupee,
  ListChecks,
  Lock,
  ShieldCheck,
} from 'lucide-react';

const BENEFITS = [
  {
    title: '₹1 Lakh to ₹20 Lakh Enquiry Range',
    description:
      'Share personal loan requirements spanning ₹1,00,000 to ₹20,00,000 for medical needs, education, home renovation, family expenses, or debt consolidation.',
    icon: IndianRupee,
  },
  {
    title: 'Guided 3-Step Loan Enquiry Assistance',
    description:
      'Enter basic personal details, share your income and loan requirement, and inspect every entry before giving consent — fast and clear on mobile or desktop.',
    icon: ListChecks,
  },
  {
    title: 'Zero Platform Enquiry Fee',
    description:
      'Submitting a personal loan enquiry on MUKTIVA is completely free. There are no upfront enquiry charges or hidden consultation fees.',
    icon: ShieldCheck,
  },
  {
    title: 'Privacy-First Initial Intake',
    description:
      'We collect only the essential contact and requirement fields needed to respond and do not ask for PAN, Aadhaar, OTPs, or bank logins here.',
    icon: Lock,
  },
  {
    title: 'Salaried, Self-Employed & Credit Guidance',
    description:
      'Whether you have steady salaried income, run a business, want CIBIL score guidance, or are reviewing options after a bank rejection, you can submit an enquiry.',
    icon: Briefcase,
  },
  {
    title: 'Review Before Consent & Reference ID',
    description:
      'Edit any step before submitting, give explicit consent, and receive a server-issued reference ID immediately upon confirmation.',
    icon: FileCheck2,
  },
];

export default function BenefitsSection() {
  return (
    <section id="benefits" className="bg-lf-bg py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-extrabold uppercase tracking-wider text-lf-green-dark sm:text-sm">
            Benefits of MUKTIVA
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-lf-navy sm:text-4xl">
            Clear Loan Application Assistance Without Clutter
          </h2>
          <p className="mt-3 text-base text-lf-muted">
            We ask only for the details needed to understand your personal loan
            enquiry and connect you transparently.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map((benefit) => {
            const Icon = benefit.icon;
            return (
              <article
                key={benefit.title}
                className="group rounded-[15px] border border-lf-line bg-white p-6 transition-all duration-200 hover:border-lf-green/50 hover:shadow-[0_18px_55px_rgba(16,37,65,0.08)]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-lf-green-soft text-lf-green-dark transition-colors group-hover:bg-lf-green group-hover:text-white">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-bold text-lf-navy">
                  {benefit.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-lf-muted">
                  {benefit.description}
                </p>
              </article>
            );
          })}
        </div>

        {/* Summary Stat Strip & Privacy Callout */}
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-[13px] border border-lf-line bg-white p-4 text-center">
            <strong className="block text-lg font-bold text-lf-navy">3 steps</strong>
            <span className="text-xs text-lf-muted sm:text-sm">Simple enquiry flow</span>
          </div>
          <div className="rounded-[13px] border border-lf-line bg-white p-4 text-center">
            <strong className="block text-lg font-bold text-lf-navy">~2 minutes</strong>
            <span className="text-xs text-lf-muted sm:text-sm">Approx. completion time</span>
          </div>
          <div className="rounded-[13px] border border-lf-line bg-white p-4 text-center">
            <strong className="tabular-nums block text-lg font-bold text-lf-navy">
              ₹1L–₹20L*
            </strong>
            <span className="text-xs text-lf-muted sm:text-sm">Illustrative request range</span>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-3.5 rounded-[13px] border border-lf-green-border bg-lf-green-tint p-4 sm:p-5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-lf-green-dark ring-1 ring-lf-green-border">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <strong className="block text-sm font-bold text-lf-navy">
              Your privacy comes first
            </strong>
            <p className="mt-1 text-sm leading-relaxed text-[#40536a]">
              We ask for basic enquiry details only. Never enter PAN, Aadhaar,
              bank account passwords, OTPs, or identity documents through this
              initial enquiry form.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
