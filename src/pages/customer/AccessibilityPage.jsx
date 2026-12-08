import { Accessibility, ArrowLeft } from 'lucide-react';
import Button from '../../components/common/Button';

export default function AccessibilityPage() {
  return (
    <div className="bg-lf-bg py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Button to="/" variant="ghost" size="sm" className="mb-6 -ml-2">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </Button>

        <article className="rounded-[18px] border border-lf-line bg-white p-6 shadow-[0_18px_55px_rgba(16,37,65,0.09)] sm:p-10">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lf-green-soft text-lf-green-dark">
              <Accessibility className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-lf-green-dark">
                Inclusive Access Commitment
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-lf-navy sm:text-3xl">
                Accessibility Statement
              </h1>
            </div>
          </div>

          <div className="mt-8 space-y-7 text-sm leading-relaxed text-[#40536a] sm:text-base">
            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                1. Accessibility Standard
              </h2>
              <p className="mt-2">
                MUKTIVA strives to ensure our personal loan enquiry website is
                accessible to all users across desktop and mobile devices,
                targeting conformance with the Web Content Accessibility
                Guidelines (WCAG) 2.2 Level AA.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                2. Accessibility Features Implemented
              </h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Keyboard Navigation &amp; Skip Link:</strong> Full
                  keyboard support across navigation, multi-step enquiry inputs,
                  custom dropdowns, FAQ accordions, and preference dialogs with
                  visible focus outlines and a <em>Skip to main content</em> link.
                </li>
                <li>
                  <strong>Color Contrast &amp; Readable Typography:</strong>{' '}
                  High-contrast foreground/background pairings, readable mobile
                  font sizing, and <code>prefers-color-scheme: dark</code>{' '}
                  support.
                </li>
                <li>
                  <strong>Semantic Landmarks &amp; Screen-Reader Labels:</strong>{' '}
                  Descriptive heading hierarchy, accessible form error
                  associations (<code>role=&quot;alert&quot;</code>,{' '}
                  <code>aria-invalid</code>, <code>aria-describedby</code>), and
                  external new-tab notices.
                </li>
                <li>
                  <strong>Reduced Motion &amp; Print Formatting:</strong> Honors{' '}
                  <code>prefers-reduced-motion</code> and provides clean print
                  styles for enquiry summaries and policy documents.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                3. Ongoing Review &amp; Feedback Contact
              </h2>
              <p className="mt-2">
                We continuously review accessibility across browsers and assistive
                technologies. If you encounter an accessibility barrier on any
                page or need assistance submitting a personal loan enquiry,
                please contact our support desk:
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Email:</strong>{' '}
                  <a
                    href="mailto:hunchmind.contact@gmail.com"
                    className="font-bold text-lf-green-dark underline hover:text-lf-navy"
                  >
                    hunchmind.contact@gmail.com
                  </a>
                </li>
                <li>
                  <strong>Support Hours:</strong> Monday – Saturday, 9:30 AM –
                  6:30 PM IST
                </li>
              </ul>
            </section>
          </div>
        </article>
      </div>
    </div>
  );
}
