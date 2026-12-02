import { AlertTriangle, ArrowLeft, ExternalLink, Shield, SlidersHorizontal } from 'lucide-react';
import Button from '../../components/common/Button';
import { usePrivacyConsent } from '../../context/PrivacyConsentContext';
import { PRIVACY_POLICY_VERSION } from '../../services/privacyConsent';
import { getPartnerNoticeConfig } from '../../utils/partnerNotice';
import { SAFE_EXTERNAL_LINK_REL, sanitizeExternalUrl } from '../../utils/urlSecurity';

const META_PRIVACY_POLICY_URL = sanitizeExternalUrl(
  'https://www.facebook.com/privacy/policy/'
);

export default function PrivacyPolicyPage() {
  const partnerNotice = getPartnerNoticeConfig();
  const { openPreferences, isAccepted, isWithdrawn, decision } =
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
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lf-green-soft text-lf-green">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-lf-green">
                Legal &amp; Data Protection
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-lf-navy sm:text-3xl">
                MUKTIVA Privacy Policy
              </h1>
            </div>
          </div>

          {/* Partner Identity Configuration Disclosure */}
          <div
            className={`mt-6 rounded-[11px] border p-4 sm:p-5 ${
              partnerNotice.isConfigured
                ? 'border-lf-green-border bg-lf-green-tint text-lf-ink'
                : 'border-amber-300 bg-amber-50 text-amber-950'
            }`}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className={`mt-0.5 h-5 w-5 shrink-0 ${
                  partnerNotice.isConfigured ? 'text-lf-green' : 'text-amber-600'
                }`}
                aria-hidden="true"
              />
              <div className="text-sm leading-relaxed">
                <p className="font-bold">
                  {partnerNotice.isConfigured
                    ? `Authorized Lending / Distribution Partner: ${partnerNotice.partnerName}`
                    : 'Lending / Distribution Partner Notice — Configuration Required Before Production'}
                </p>
                <p className="mt-1">{partnerNotice.summaryText}</p>
              </div>
            </div>
          </div>

          <div className="mt-8 space-y-7 text-sm leading-relaxed text-[#40536a] sm:text-base">
            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                1. Platform Scope
              </h2>
              <p className="mt-2">
                MUKTIVA operates as a personal loan enquiry and referral
                platform, not a bank or lending institution. This Privacy Policy
                explains what information is collected through our initial
                personal loan enquiry form and how that information is used.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                2. Information Collected in the Initial Enquiry
              </h2>
              <p className="mt-2">
                When you voluntarily submit an enquiry at <code>/apply</code>, we
                collect only the following information:
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Personal Details:</strong> Full name, 10-digit Indian
                  mobile number, current city, and employment type (Salaried or
                  Self-employed).
                </li>
                <li>
                  <strong>Financial Requirements:</strong> Monthly in-hand income,
                  company name or business type, work experience bracket, desired
                  loan amount (₹1 lakh to ₹20 lakh), existing monthly EMI, and loan
                  purpose.
                </li>
                <li>
                  <strong>Consent Record:</strong> Confirmation of your voluntary
                  submission and consent checkbox selection.
                </li>
              </ul>
              <p className="mt-3 font-bold text-lf-navy">
                MUKTIVA does NOT collect PAN, Aadhaar, bank account credentials,
                OTPs, or identity document uploads on the initial enquiry form.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                3. How Your Information Is Used &amp; Shared
              </h2>
              <p className="mt-2">
                Your submitted information is used to process your personal loan
                enquiry, generate a server-side reference ID, and enable our team
                or the identified lending/distribution partner to contact you
                regarding your enquiry.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                4. Advertising Technologies, Meta Pixel &amp; Consent Preferences
              </h2>
              <p className="mt-2">
                Separate from submitting a personal loan enquiry, this website
                includes an optional integration for{' '}
                <strong>Meta Pixel</strong> (Pixel ID:{' '}
                <code>1544828377479579</code>), an advertising measurement tool
                provided by Meta Platforms. Submitting a loan enquiry consent
                on <code>/apply</code> does <strong>not</strong> enable Meta
                Pixel or grant advertising tracking consent.
              </p>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>
                  <strong>Opt-In Required &amp; Disabled by Default:</strong>{' '}
                  Meta Pixel stays disabled unless you separately choose{' '}
                  <em>Accept Advertising Cookies</em>. Essential website
                  functionality remains available if you reject advertising
                  cookies.
                </li>
                <li>
                  <strong>Information Meta May Receive:</strong> When you
                  grant advertising consent and visit eligible public pages,
                  Meta&apos;s script may receive browser, device, cookie/identifier,
                  referral/page URL, and technical event metadata sent by your
                  browser directly to Meta for advertising measurement,
                  campaign attribution, and ad optimization.
                </li>
                <li>
                  <strong>Events Recorded When Enabled:</strong> MUKTIVA
                  triggers only standard <code>PageView</code> events on public
                  customer pages and a standard <code>Lead</code> event after
                  our server confirms your enquiry and returns an official
                  reference ID. Authenticated partner (DSA) and administrator
                  portal routes are excluded.
                </li>
                <li>
                  <strong>No Financial or Enquiry PII Sent to Meta:</strong>{' '}
                  MUKTIVA does not transmit your name, mobile number, city,
                  monthly income, employer/company name, loan amount, existing
                  EMI, loan purpose, or official reference ID as Meta Pixel
                  event parameters, and automatic form-field capture / advanced
                  matching remain disabled in our code.
                </li>
                <li>
                  <strong>Rejecting or Withdrawing Consent:</strong> You can
                  reject optional advertising cookies initially or withdraw
                  previously granted consent at any time using{' '}
                  <strong>Privacy Preferences</strong> in the website footer or
                  the button below. Withdrawing consent stops future Meta Pixel
                  tracking in this browser and signals opt-out to the active
                  script without interrupting your enquiry; events already
                  transmitted prior to withdrawal cannot be retroactively
                  recalled.
                </li>
                <li>
                  <strong>Meta Privacy Information:</strong> Details on how
                  Meta processes data are described in Meta&apos;s{' '}
                  {META_PRIVACY_POLICY_URL ? (
                    <a
                      href={META_PRIVACY_POLICY_URL}
                      target="_blank"
                      rel={SAFE_EXTERNAL_LINK_REL}
                      className="inline-flex items-center gap-1 font-bold text-lf-green underline hover:text-lf-green-dark"
                    >
                      Privacy Policy
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <span>Privacy Policy</span>
                  )}
                  .
                </li>
              </ul>

              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-lf-line bg-lf-bg/70 p-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={openPreferences}
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  Manage Advertising Preferences
                </Button>
                <span className="text-xs text-lf-muted">
                  Current advertising status:{' '}
                  <strong className="text-lf-navy">
                    {isAccepted
                      ? 'Accepted'
                      : isWithdrawn
                        ? 'Withdrawn (Disabled)'
                        : decision === 'rejected'
                          ? 'Rejected (Disabled)'
                          : 'Disabled (No consent saved)'}
                  </strong>{' '}
                  &middot; Policy version: {PRIVACY_POLICY_VERSION}
                </span>
              </div>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                5. Privacy Contact &amp; Legal Review Configuration (Pending
                Approval)
              </h2>
              <p className="mt-2 text-lf-muted">
                [Data Fiduciary Legal Entity Name, Registered Address,
                Grievance Officer Name, Contact Email, Cookie/Data Retention
                Schedule, and Final Regulatory Legal Review Placeholder — Must be
                completed and approved for Indian statutory compliance before
                production launch.]
              </p>
            </section>
          </div>
        </article>
      </div>
    </div>
  );
}
