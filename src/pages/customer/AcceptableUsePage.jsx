import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import Button from '../../components/common/Button';

export default function AcceptableUsePage() {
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
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-lf-green-dark">
                Platform Rules &amp; Intellectual Property
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-lf-navy sm:text-3xl">
                Acceptable Use Policy &amp; Copyright Notice
              </h1>
            </div>
          </div>

          <div className="mt-8 space-y-7 text-sm leading-relaxed text-[#40536a] sm:text-base">
            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                1. Acceptable Use of the Platform
              </h2>
              <p className="mt-2">
                MUKTIVA is provided solely for genuine individuals seeking to
                submit personal loan enquiries in India and authorized partners
                operating within their assigned portal permissions. By using
                this website, you agree not to:
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5">
                <li>
                  Submit false, fraudulent, or unauthorized third-party mobile
                  numbers, names, or financial details.
                </li>
                <li>
                  Run automated scripts, scrapers, spam floods, denial-of-service
                  traffic, or attempts to bypass rate limits or security
                  controls.
                </li>
                <li>
                  Attempt unauthorized access to restricted DSA Partner or Super
                  Admin portal routes or backend API endpoints.
                </li>
                <li>
                  Submit sensitive identity or banking credentials (such as PAN,
                  Aadhaar, OTPs, or passwords) into free-text enquiry fields.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                2. Copyright &amp; Intellectual Property
              </h2>
              <p className="mt-2">
                All branding elements, logos, copy, layout components, and custom
                code on this website are the intellectual property of MUKTIVA and
                its engineering partner Hunchmind Groups, except where third-party
                open-source licenses apply. Unauthorized reproduction,
                impersonation, or misleading framing of the MUKTIVA brand is
                prohibited.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-lf-navy">
                3. Copyright / DMCA &amp; Abuse Reporting Contact
              </h2>
              <p className="mt-2">
                If you believe content on this platform infringes your copyright
                or wish to report platform misuse, please send a detailed notice
                identifying the material and your contact information to{' '}
                <a
                  href="mailto:hunchmind.contact@gmail.com"
                  className="font-bold text-lf-green-dark underline hover:text-lf-navy"
                >
                  hunchmind.contact@gmail.com
                </a>
                .
              </p>
              <p className="mt-2 text-lf-muted">
                [OWNER ACTION REQUIRED: Insert Designated Copyright / Legal
                Notice Agent Name and Registered Office Mailing Address prior to
                production launch if required by applicable jurisdiction.]
              </p>
              <p className="mt-3 text-sm">
                See also our{' '}
                <Link
                  to="/terms-and-conditions"
                  className="font-bold text-lf-green-dark underline hover:text-lf-navy"
                >
                  Terms and Conditions
                </Link>{' '}
                and{' '}
                <Link
                  to="/privacy-policy"
                  className="font-bold text-lf-green-dark underline hover:text-lf-navy"
                >
                  Privacy Policy
                </Link>
                .
              </p>
            </section>
          </div>
        </article>
      </div>
    </div>
  );
}
