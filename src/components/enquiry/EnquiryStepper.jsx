import { Check } from 'lucide-react';

const DEFAULT_THREE_STEPS = [
  { number: 1, title: 'Personal Details', subtitle: 'Basic contact & profile' },
  { number: 2, title: 'Financial Requirements', subtitle: 'Income & loan details' },
  { number: 3, title: 'Review & Consent', subtitle: 'Verify & submit' },
];

export default function EnquiryStepper({
  currentStep,
  steps = DEFAULT_THREE_STEPS,
  showDesktopPills = true,
}) {
  const progressPercent = Math.round((currentStep / steps.length) * 100);
  const gridColsClass =
    steps.length === 5
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5'
      : 'grid-cols-1 sm:grid-cols-3';

  return (
    <div className="mb-7">
      {/* Progress Bar */}
      <div className="mb-4">
        <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#52627E]">
          <span className="uppercase tracking-wide">
            Step {currentStep} of {steps.length} &mdash;{' '}
            <span className="text-[#102B68]">
              {steps.find((s) => s.number === currentStep)?.title || ''}
            </span>
          </span>
          <span className="tabular-nums font-extrabold text-[#1558D6]">
            {progressPercent}%
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Enquiry form progress"
          className="h-2 w-full overflow-hidden rounded-full bg-[#E5EDF7]"
        >
          <div
            className="h-full rounded-full bg-[#17852E] transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Step Indicators */}
      <ol
        className={`grid gap-2.5 ${gridColsClass} ${
          showDesktopPills ? '' : 'lg:hidden'
        }`}
      >
        {steps.map((step) => {
          const isCompleted = currentStep > step.number;
          const isCurrent = currentStep === step.number;

          return (
            <li
              key={step.number}
              aria-current={isCurrent ? 'step' : undefined}
              className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 transition-colors ${
                isCurrent
                  ? 'border-[#1558D6] bg-[#EDF6FF]'
                  : isCompleted
                    ? 'border-[#BCE6C6] bg-[#E9F8ED]'
                    : 'border-[#E5EDF7] bg-white'
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                  isCompleted
                    ? 'bg-[#17852E] text-white'
                    : isCurrent
                      ? 'bg-[#1558D6] text-white'
                      : 'bg-[#EDF6FF] text-[#52627E]'
                }`}
              >
                {isCompleted ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  step.number
                )}
              </span>

              <div className="min-w-0">
                <p
                  className={`truncate text-xs font-extrabold sm:text-sm ${
                    isCurrent || isCompleted ? 'text-[#102B68]' : 'text-[#52627E]'
                  }`}
                >
                  {step.title}
                </p>
                {step.subtitle && (
                  <p className="truncate text-xs text-[#52627E]">{step.subtitle}</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
