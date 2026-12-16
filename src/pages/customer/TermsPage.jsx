import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FileText } from 'lucide-react';
import {
  PolicyBottomReturnBanner,
  PolicyTopBackButton,
} from '../../components/common/PolicyReturnAction';
import { useCustomerApplicationState } from '../../context/CustomerApplicationStateContext';
import { getPartnerNoticeConfig } from '../../utils/partnerNotice';

export default function TermsPage() {
  const location = useLocation();
  const partnerNotice = getPartnerNoticeConfig();
  const { applicationState, markPolicyReviewed } =
    useCustomerApplicationState();

  const cameFromApplyForm = Boolean(
    location.state?.fromApplyForm || applicationState?.hasPendingFormReturn
  );

  useEffect(() => {
    if (cameFromApplyForm) {
      markPolicyReviewed('termsAndConditions');
    }
  }, [cameFromApplyForm, markPolicyReviewed]);

  return (
    <div className="bg-lf-bg py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <PolicyTopBackButton />

        <article className="rounded-[18px] border border-lf-line bg-white p-6 shadow-[0_18px_55px_rgba(16,37,65,0.09)] sm:p-10">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lf-green-soft text-lf-green-dark">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-lf-green-dark">
                Platform Usage Terms
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-lf-navy sm:text-3xl">
                Terms and Conditions
              </h1>
            </div>
          </div>

          <div className="mt-8 space-y-7 text-sm leading-relaxed text-[#40536a] sm:text-base">
            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                1. Nature of Service
              </h2>
              <p className="mt-2">
                MUKTIVA is an enquiry and referral platform, not a bank, NBFC,
                or lending institution. MUKTIVA facilitates the collection of
                personal loan enquiries and connects applicants with relevant
                lending or distribution partners.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                2. No Guarantee of Loan Approval
              </h2>
              <p className="mt-2">
                Submitting a personal loan enquiry through MUKTIVA does not
                constitute a loan offer or guarantee approval. Loan eligibility,
                verification, interest rates, fees, tenure, and final loan
                approval are determined independently by the relevant lending
                partner.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                3. Accuracy of Information &amp; Voluntary Consent
              </h2>
              <p className="mt-2">
                By submitting an enquiry, you confirm that the personal and
                financial requirement details you provide are accurate and that you
                voluntarily authorize MUKTIVA and its identified lending or
                distribution partner to contact you regarding your enquiry. See
                our{' '}
                <Link
                  to="/privacy-policy"
                  state={{ fromApplyForm: cameFromApplyForm }}
                  className="font-bold text-lf-green-dark underline hover:text-lf-navy"
                >
                  Privacy Policy
                </Link>
                ,{' '}
                <Link
                  to="/cookie-policy"
                  className="font-bold text-lf-green-dark underline hover:text-lf-navy"
                >
                  Cookie Policy
                </Link>
                , and{' '}
                <Link
                  to="/acceptable-use"
                  className="font-bold text-lf-green-dark underline hover:text-lf-navy"
                >
                  Acceptable Use Policy
                </Link>
                .
              </p>
              {!partnerNotice.isConfigured && (
                <p className="mt-2 rounded-[11px] border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950 sm:text-sm">
                  Configuration Notice: The exact legal entity name of the lending
                  / distribution partner requires configuration prior to
                  production launch.
                </p>
              )}
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                4. No Enquiry Fee
              </h2>
              <p className="mt-2">
                MUKTIVA does not charge customers any fee for submitting a
                personal loan enquiry through this website.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                5. Governing Contact &amp; Legal Entity Details
              </h2>
              <p className="mt-2">
                For support inquiries, contact{' '}
                <a
                  href="mailto:hunchmind.contact@gmail.com"
                  className="font-bold text-lf-green-dark underline hover:text-lf-navy"
                >
                  hunchmind.contact@gmail.com
                </a>{' '}
                (Mon – Sat, 9:30 AM – 6:30 PM IST).
              </p>
              <p className="mt-2 text-lf-muted">
                [OWNER ACTION REQUIRED: Insert Legal Entity Name, Registered
                Office Address, and Governing Jurisdiction / Dispute Resolution
                Clause prior to commercial launch.]
              </p>
            </section>
          </div>

          <PolicyBottomReturnBanner policyName="Terms and Conditions" />
        </article>
      </div>
    </div>
  );
}
