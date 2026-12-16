import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  ExternalLink,
  Shield,
  SlidersHorizontal,
} from 'lucide-react';
import Button from '../../components/common/Button';
import {
  PolicyBottomReturnBanner,
  PolicyTopBackButton,
} from '../../components/common/PolicyReturnAction';
import { useCustomerApplicationState } from '../../context/CustomerApplicationStateContext';
import { usePrivacyConsent } from '../../context/PrivacyConsentContext';
import { PRIVACY_POLICY_VERSION } from '../../services/privacyConsent';
import { getPartnerNoticeConfig } from '../../utils/partnerNotice';
import { SAFE_EXTERNAL_LINK_REL, sanitizeExternalUrl } from '../../utils/urlSecurity';

const META_PRIVACY_POLICY_URL = sanitizeExternalUrl(
  'https://www.facebook.com/privacy/policy/'
);
const GOOGLE_PRIVACY_POLICY_URL = sanitizeExternalUrl(
  'https://policies.google.com/privacy'
);

export default function PrivacyPolicyPage() {
  const location = useLocation();
  const partnerNotice = getPartnerNoticeConfig();
  const { openPreferences, isAccepted, isWithdrawn, decision, analyticsEnabled } =
    usePrivacyConsent();
  const { applicationState, markPolicyReviewed } =
    useCustomerApplicationState();

  const cameFromApplyForm = Boolean(
    location.state?.fromApplyForm || applicationState?.hasPendingFormReturn
  );

  useEffect(() => {
    if (cameFromApplyForm) {
      markPolicyReviewed('privacyPolicy');
    }
  }, [cameFromApplyForm, markPolicyReviewed]);

  return (
    <div className="bg-lf-bg py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <PolicyTopBackButton />

        <article className="rounded-[18px] border border-lf-line bg-white p-6 shadow-[0_18px_55px_rgba(16,37,65,0.09)] sm:p-10">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lf-green-soft text-lf-green-dark">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-lf-green-dark">
                Legal &amp; Data Protection
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-lf-navy sm:text-3xl">
                MUKTIVA Privacy Policy
              </h1>
              <p className="mt-1 text-xs text-lf-muted">
                Policy Version: {PRIVACY_POLICY_VERSION} &middot; Effective Date: 8 December 2026
              </p>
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
                  partnerNotice.isConfigured ? 'text-lf-green-dark' : 'text-amber-600'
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
                1. Data Controller / Data Fiduciary &amp; Platform Scope
              </h2>
              <p className="mt-2">
                MUKTIVA operates as a personal loan enquiry and referral
                platform, not a bank, NBFC, or lending institution. This Privacy
                Policy explains what personal information is collected through
                this website, why it is processed, who receives it, and how you
                can exercise your privacy choices.
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Platform Brand &amp; Technical Operator:</strong> MUKTIVA
                  (engineered by Hunchmind Groups).
                </li>
                <li>
                  <strong>Verified Support Contact:</strong>{' '}
                  <a
                    href="mailto:hunchmind.contact@gmail.com"
                    className="font-bold text-lf-green-dark underline hover:text-lf-navy"
                  >
                    hunchmind.contact@gmail.com
                  </a>{' '}
                  (Mon – Sat, 9:30 AM – 6:30 PM IST).
                </li>
                <li>
                  <strong>Legal Entity &amp; Registered Address (Pending Owner Completion):</strong>{' '}
                  [OWNER ACTION REQUIRED: Insert registered legal entity name,
                  company/business registration number if applicable, and full
                  registered office address prior to commercial production launch.]
                </li>
                <li>
                  <strong>Grievance Officer / Data Protection Contact (Pending Owner Review):</strong>{' '}
                  [OWNER ACTION REQUIRED: Insert Grievance Officer name and
                  dedicated privacy contact email, or Data Protection Officer details
                  if appointed or statutorily required under applicable law.]
                </li>
              </ul>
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
                  <strong>Consent &amp; Reference Evidence:</strong> Confirmation of
                  your voluntary submission, consent checkbox selection, and a
                  server-generated reference ID.
                </li>
                <li>
                  <strong>Technical &amp; Security Metadata:</strong> Standard HTTP
                  request metadata processed by hosting and API security logs for
                  abuse prevention, rate limiting, and portal authentication
                  auditing.
                </li>
              </ul>
              <p className="mt-3 font-bold text-lf-navy">
                MUKTIVA does NOT collect PAN, Aadhaar, bank account credentials,
                OTPs, or identity document uploads on the initial enquiry form.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                3. Purposes of Processing &amp; Legal Basis
              </h2>
              <p className="mt-2">
                Your enquiry details are processed solely to record your loan
                enquiry, generate an official reference ID, prevent spam/abuse,
                and enable our team or the specifically identified lending or
                distribution partner to contact you regarding your request.
              </p>
              <p className="mt-2 rounded-xl border border-lf-line bg-lf-bg/70 p-3.5 text-sm">
                <strong>Legal Basis Notice (Pending Legal Counsel Sign-Off):</strong>{' '}
                Processing relies on your voluntary submission and explicit consent
                checkbox at <code>/apply</code> (and separate opt-in consent for
                optional advertising cookies). [LEGAL REVIEW REQUIRED: Confirm exact
                statutory lawful-basis wording under the Digital Personal Data
                Protection Act, 2023 (India) and any other applicable jurisdictions.]
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                4. Third-Party Sharing &amp; International Data Transfers
              </h2>
              <p className="mt-2">
                We do not sell your personal enquiry data to unrelated data
                brokers. Depending on your interactions, data may be processed by:
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Authorized Lending / Distribution Partner:</strong>{' '}
                  {partnerNotice.isConfigured
                    ? partnerNotice.partnerName
                    : '[Pending Production Configuration — exact legal partner entity name must be configured before live lead routing.]'}
                </li>
                <li>
                  <strong>Infrastructure &amp; Database Hosting Providers:</strong>{' '}
                  Vercel (application hosting) and MongoDB Atlas (encrypted
                  database storage), plus Telegram bot notifications strictly to
                  authorized internal partner/admin operators when configured.
                </li>
                <li>
                  <strong>Google Analytics 4 (Measurement):</strong> Processes
                  sanitized page-view and aggregate form interaction signals
                  without receiving enquiry form PII. Read{' '}
                  {GOOGLE_PRIVACY_POLICY_URL ? (
                    <a
                      href={GOOGLE_PRIVACY_POLICY_URL}
                      target="_blank"
                      rel={SAFE_EXTERNAL_LINK_REL}
                      className="inline-flex items-center gap-1 font-bold text-lf-green-dark underline hover:text-lf-navy"
                    >
                      Google&apos;s Privacy Policy
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  ) : (
                    <span>Google&apos;s Privacy Policy</span>
                  )}
                  .
                </li>
                <li>
                  <strong>Meta Platforms (Optional Advertising Consent Only):</strong>{' '}
                  Active solely if you opt in via Privacy Preferences.
                </li>
              </ul>
              <p className="mt-2">
                <strong>Cross-Border Processing:</strong> Cloud hosting, analytics,
                and optional advertising services may process technical metadata on
                servers located outside India. [LEGAL REVIEW REQUIRED: Confirm
                applicable cross-border transfer disclosures and safeguards.]
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                5. Analytics, Advertising Technologies, Meta Pixel &amp; Consent Preferences
              </h2>
              <p className="mt-2">
                Separate from submitting a personal loan enquiry, this website
                uses <strong>Google Analytics 4</strong> (Measurement ID:{' '}
                <code>G-QJ0G2K0TYP</code>) for aggregate performance and usage
                measurement, and includes an optional consent-gated integration
                for <strong>Meta Pixel</strong> (Pixel ID:{' '}
                <code>1544828377479579</code>). Submitting a loan enquiry consent
                on <code>/apply</code> does <strong>not</strong> enable Meta
                Pixel or grant advertising tracking consent.
              </p>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>
                  <strong>Meta Pixel Opt-In Required &amp; Disabled by Default:</strong>{' '}
                  Meta Pixel stays disabled unless you separately choose{' '}
                  <em>Accept Advertising Cookies</em>. Essential website
                  functionality remains available if you reject advertising
                  cookies.
                </li>
                <li>
                  <strong>Information Meta May Receive When Enabled:</strong> When
                  you grant advertising consent and visit eligible public pages,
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
                  <strong>No Financial or Enquiry PII Sent to Trackers:</strong>{' '}
                  MUKTIVA does not transmit your name, mobile number, city,
                  monthly income, employer/company name, loan amount, existing
                  EMI, loan purpose, or official reference ID to GA4 or Meta
                  Pixel, and automatic Meta form-field capture / advanced
                  matching remain disabled in code.
                </li>
                <li>
                  <strong>Managing or Withdrawing Preferences:</strong> You can
                  accept, reject, or withdraw optional Meta Pixel advertising
                  cookies and pause Google Analytics 4 measurement anytime via{' '}
                  <strong>Privacy Preferences</strong> in the footer, our{' '}
                  <Link
                    to="/cookie-policy"
                    className="font-bold text-lf-green-dark underline hover:text-lf-navy"
                  >
                    Cookie Policy
                  </Link>
                  , or the button below.
                </li>
                <li>
                  <strong>Meta Privacy Information:</strong> Details on how
                  Meta processes data are described in Meta&apos;s{' '}
                  {META_PRIVACY_POLICY_URL ? (
                    <a
                      href={META_PRIVACY_POLICY_URL}
                      target="_blank"
                      rel={SAFE_EXTERNAL_LINK_REL}
                      className="inline-flex items-center gap-1 font-bold text-lf-green-dark underline hover:text-lf-navy"
                    >
                      Privacy Policy
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="sr-only"> (opens in a new tab)</span>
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
                  Advertising:{' '}
                  <strong className="text-lf-navy">
                    {isAccepted
                      ? 'Accepted'
                      : isWithdrawn
                        ? 'Withdrawn (Disabled)'
                        : decision === 'rejected'
                          ? 'Rejected (Disabled)'
                          : 'Disabled (No consent saved)'}
                  </strong>{' '}
                  &middot; Analytics:{' '}
                  <strong className="text-lf-navy">
                    {analyticsEnabled !== false ? 'Active' : 'Paused'}
                  </strong>{' '}
                  &middot; Version: {PRIVACY_POLICY_VERSION}
                </span>
              </div>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                6. Data Retention &amp; Security Measures
              </h2>
              <p className="mt-2">
                We enforce HTTPS transport encryption, strict server-side input
                validation, role-based portal access controls, HttpOnly session
                cookies, and CSP protections.
              </p>
              <p className="mt-2 rounded-xl border border-lf-line bg-lf-bg/70 p-3.5 text-sm">
                <strong>Retention Schedule (Pending Owner Legal Configuration):</strong>{' '}
                [OWNER ACTION REQUIRED: Specify exact retention period for
                submitted loan enquiries, security audit logs, and deletion
                timelines upon customer request.]
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                7. Your Privacy Rights &amp; Automated Decision Notice
              </h2>
              <p className="mt-2">
                Subject to applicable law, you may request access to, correction
                of, or deletion of your submitted enquiry records, or withdraw
                consent for enquiry follow-up by emailing{' '}
                <a
                  href="mailto:hunchmind.contact@gmail.com"
                  className="font-bold text-lf-green-dark underline hover:text-lf-navy"
                >
                  hunchmind.contact@gmail.com
                </a>{' '}
                (please include your official reference ID if available). You
                may also lodge a privacy complaint with the Grievance Officer
                contact once configured or the relevant statutory authority
                [LEGAL REVIEW REQUIRED: specify supervisory authority].
              </p>
              <p className="mt-2">
                <strong>No Automated Underwriting:</strong> MUKTIVA does not make
                automated loan eligibility, credit-scoring, or approval decisions.
                All lending evaluations are made independently by the relevant
                lending partner.
              </p>
            </section>
          </div>

          <PolicyBottomReturnBanner policyName="Privacy Policy" />
        </article>
      </div>
    </div>
  );
}
