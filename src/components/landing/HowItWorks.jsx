import { ArrowRight, Info } from 'lucide-react';
import Button from '../common/Button';

const STEPS = [
  {
    stepNumber: '1',
    title: 'Verify mobile via OTP',
    description: 'Confirm your 10-digit Indian mobile number securely.',
  },
  {
    stepNumber: '2',
    title: 'Personal & product details',
    description: 'Enter legal name, email, city, PIN code & loan product.',
  },
  {
    stepNumber: '3',
    title: 'Finances & employment',
    description: 'Share income, employer/business, EMI & loan amount.',
  },
  {
    stepNumber: '4',
    title: 'CIBIL consent & PAN',
    description: 'Enter your PAN and provide your concern. ',
  },
  {
    stepNumber: '5',
    title: 'Review & submit',
    description: 'Confirm accuracy & consent to get loan elegibility',
  },
  {
    stepNumber: '6',
    title: 'Track & upload docs',
    description: 'Upload documents only if requested after lender review.',
  },
];

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="border-y border-[#E7EDF6] bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#1558D6] sm:text-sm">
            Guided Workflow
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#102B68] sm:text-4xl">
            A Simple, Guided Journey
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#52627E]">
            From verified enquiry submission to status tracking and post-review
            document submission, follow every step clearly at your own pace.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {STEPS.map((step) => (
            <div
              key={step.stepNumber}
              className="flex flex-col items-center rounded-[18px] border border-[#E7EDF6] bg-[#F7FAFF] px-3.5 py-5 text-center shadow-[0_9px_26px_rgba(25,63,125,0.035)]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EDF5FF] text-sm font-extrabold text-[#1558D6]">
                {step.stepNumber}
              </span>
              <h3 className="mt-3 text-sm font-extrabold text-[#102B68]">
                {step.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#52627E]">
                {step.description}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Button to="/apply" size="lg">
            Start your application
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>

        <div className="mx-auto mt-8 flex max-w-3xl items-start gap-3 rounded-2xl border border-[#C9DCFF] bg-[#EDF6FF] px-5 py-4 text-sm text-[#172B4D]">
          <Info
            className="mt-0.5 h-5 w-5 shrink-0 text-[#1558D6]"
            aria-hidden="true"
          />
          <p>
            <strong className="font-extrabold text-[#102B68]">
              Honest Process Notice:{' '}
            </strong>
            Your document upload options remain disabled until our review team
            evaluates your enquiry and specifies which documents are required.
            Filing an enquiry will never trigger an unauthorised credit check,
            nor does it constitute a loan approval guarantee.
          </p>
        </div>
      </div>
    </section>
  );
}
