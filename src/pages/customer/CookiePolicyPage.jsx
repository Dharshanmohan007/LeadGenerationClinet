import { Link } from 'react-router-dom';
import { ArrowLeft, Cookie, SlidersHorizontal } from 'lucide-react';
import Button from '../../components/common/Button';
import { usePrivacyConsent } from '../../context/PrivacyConsentContext';
import { PRIVACY_POLICY_VERSION } from '../../services/privacyConsent';

export default function CookiePolicyPage() {
  const { openPreferences, isAccepted, isWithdrawn, decision, analyticsEnabled } =
    usePrivacyConsent();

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
              <Cookie className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-lf-green-dark">
                Privacy &amp; Storage Transparency
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-lf-navy sm:text-3xl">
                Cookie &amp; Tracking Technologies Policy
              </h1>
            </div>
          </div>

          <div className="mt-8 space-y-7 text-sm leading-relaxed text-[#40536a] sm:text-base">
            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                1. Overview of Storage &amp; Tracking Technologies
              </h2>
              <p className="mt-2">
                MUKTIVA minimizes browser storage and third-party tracking. Public
                visitors do not use authentication cookies or browser web storage
                (local or session storage) tokens. Below is the complete
                inventory of browser storage, cookies, and analytics/advertising
                tags used on this website.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                2. Strictly Necessary Browser Storage &amp; Security Cookies
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>
                  <strong>Privacy Preference Record (IndexedDB):</strong> Stored
                  locally in <code>muktiva_privacy_preferences</code> to remember
                  your advertising and analytics choices so your opt-in or opt-out
                  persists across visits without re-prompting unnecessarily.
                </li>
                <li>
                  <strong>Portal Session Cookie (<code>muktiva_session</code>):</strong>{' '}
                  <code>HttpOnly</code>, <code>Secure</code> session cookie issued
                  by the backend API strictly when authorized DSA Partners or
                  Super Admins sign in to restricted portal routes. Never set for
                  ordinary public enquiry visitors.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                3. Analytics Measurement (Google Analytics 4)
              </h2>
              <p className="mt-2">
                MUKTIVA uses Google Analytics 4 (Measurement ID:{' '}
                <code>G-QJ0G2K0TYP</code>) to understand aggregate public page
                views and form funnel steps. Before sending events, our code
                strips URL query parameters, tokens, IDs, and potential PII. No
                enquiry form inputs (name, mobile number, income, employer, or
                reference ID) are transmitted to Google Analytics.
              </p>
              <p className="mt-2">
                You can pause or re-enable Google Analytics 4 measurement on this
                browser anytime via <strong>Privacy Preferences</strong> below.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                4. Optional Advertising Cookies (Meta Pixel)
              </h2>
              <p className="mt-2">
                Meta Pixel (Pixel ID: <code>1544828377479579</code>) is{' '}
                <strong>disabled by default</strong> and never loads until you
                explicitly select <em>Accept Advertising Cookies</em>. When
                enabled, it records only public <code>PageView</code> events and a
                confirmed <code>Lead</code> event (with no PII parameters).
                Rejecting or withdrawing advertising consent never blocks loan
                enquiry submission.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                5. Manage Your Preferences
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-lf-line bg-lf-bg/70 p-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={openPreferences}
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  Open Privacy Preferences
                </Button>
                <span className="text-xs text-lf-muted">
                  Advertising:{' '}
                  <strong className="text-lf-navy">
                    {isAccepted
                      ? 'Accepted'
                      : isWithdrawn
                        ? 'Withdrawn (Disabled)'
                        : decision === 'rejected'
                          ? 'Rejected (Disabled)'
                          : 'Disabled (Default)'}
                  </strong>{' '}
                  &middot; Analytics:{' '}
                  <strong className="text-lf-navy">
                    {analyticsEnabled !== false ? 'Active' : 'Paused'}
                  </strong>{' '}
                  &middot; Version: {PRIVACY_POLICY_VERSION}
                </span>
              </div>
              <p className="mt-4 text-sm">
                For more information, read our{' '}
                <Link
                  to="/privacy-policy"
                  className="font-bold text-lf-green-dark underline hover:text-lf-navy"
                >
                  Privacy Policy
                </Link>{' '}
                or contact{' '}
                <a
                  href="mailto:hunchmind.contact@gmail.com"
                  className="font-bold text-lf-green-dark underline hover:text-lf-navy"
                >
                  hunchmind.contact@gmail.com
                </a>
                .
              </p>
            </section>
          </div>
        </article>
      </div>
    </div>
  );
}
