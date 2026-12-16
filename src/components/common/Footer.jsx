import { Link } from 'react-router-dom';
import { Building2, Clock, ExternalLink, Mail, ShieldCheck } from 'lucide-react';
import { usePrivacyConsent } from '../../context/PrivacyConsentContext';
import BrandLogo from './BrandLogo';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const { openPreferences } = usePrivacyConsent();

  return (
    <footer className="bg-[#102B68] text-[#dce8ff]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="lg:col-span-1">
            <Link
              to="/"
              aria-label="MUKTIVA — Freedom Begins With Financial Clarity"
              className="inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD12F]"
            >
              <BrandLogo size="md" lazy surface="dark" />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-[#c6d6f6]">
              Bridging personal loan applicants across India with trusted
              lending and distribution partners via a streamlined,
              OTP-authenticated enquiry and guided documentation process.
            </p>
          </div>

          {/* Customer Navigation */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#FFD12F]">
              Explore
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="transition-colors hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/#solutions"
                  className="transition-colors hover:text-white"
                >
                  Loan Solutions
                </Link>
              </li>
              <li>
                <Link
                  to="/#how-it-works"
                  className="transition-colors hover:text-white"
                >
                  How It Works
                </Link>
              </li>
              <li>
                <Link
                  to="/#about-us"
                  className="transition-colors hover:text-white"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/#faq" className="transition-colors hover:text-white">
                  FAQ
                </Link>
              </li>
              <li>
                <Link
                  to="/apply"
                  className="font-bold text-[#6fe094] transition-colors hover:text-white"
                >
                  Apply Now
                </Link>
              </li>
              <li>
                <Link
                  to="/customer/login"
                  className="font-semibold text-[#FFD12F] transition-colors hover:text-white"
                >
                  Customer Application Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Portals */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#FFD12F]">
              Legal &amp; Portals
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  to="/privacy-policy"
                  className="transition-colors hover:text-white"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/cookie-policy"
                  className="transition-colors hover:text-white"
                >
                  Cookie Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/terms-and-conditions"
                  className="transition-colors hover:text-white"
                >
                  Terms and Conditions
                </Link>
              </li>
              <li>
                <Link
                  to="/acceptable-use"
                  className="transition-colors hover:text-white"
                >
                  Acceptable Use &amp; Copyright
                </Link>
              </li>
              <li>
                <Link
                  to="/accessibility"
                  className="transition-colors hover:text-white"
                >
                  Accessibility Statement
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openPreferences}
                  className="cursor-pointer text-left text-[#dce8ff] transition-colors hover:text-white focus-visible:outline-none focus-visible:underline"
                >
                  Privacy Preferences
                </button>
              </li>
              <li className="border-t border-white/15 pt-2">
                <Link
                  to="/dsa/login"
                  className="text-[#c6d6f6] transition-colors hover:text-white"
                >
                  DSA Partner Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Developer Attribution */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#FFD12F]">
              Contact &amp; Support
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-[#dce8ff]">
              <li className="flex items-start gap-2.5">
                <Mail
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#FFD12F]"
                  aria-hidden="true"
                />
                <span>
                  <strong className="block text-xs font-semibold text-white">
                    Enquiry Support Desk
                  </strong>
                  <span>
                    <a
                      href="https://mail.google.com/mail/?view=cm&fs=1&to=hunchmind.contact@gmail.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#dce8ff] transition-colors hover:text-[#FFD12F] hover:underline"
                    >
                      <span>hunchmind.contact@gmail.com</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </span>
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#FFD12F]"
                  aria-hidden="true"
                />
                <span>
                  <strong className="block text-xs font-semibold text-white">
                    Support Hours
                  </strong>
                  <span>Mon – Sat, 10:00 AM – 5:30 PM IST</span>
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Building2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#FFD12F]"
                  aria-hidden="true"
                />
                <span>
                  <strong className="block text-xs font-semibold text-white">
                    Developed by Hunchmind Groups
                  </strong>
                  <span>Digital Engineering &amp; Platform Partner</span>
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Mandatory Platform Disclaimer */}
        <div className="mt-10 rounded-2xl border border-white/15 bg-[#0d2458] p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-[#6fe094]"
              aria-hidden="true"
            />
            <p className="text-xs leading-relaxed text-[#dce8ff] sm:text-sm">
              <strong className="font-semibold text-white">
                Important Disclaimer:{' '}
              </strong>
              MUKTIVA operates strictly as a loan enquiry and partner-referral
              service and is not a bank, NBFC, or direct lender. Lodging an
              enquiry does not assure loan eligibility or sanction. Credit
              assessment, applicable interest rates, final loan terms, and
              disbursement decisions are determined exclusively by the
              respective lending partner.
            </p>
          </div>
        </div>

        {/* Copyright & Developer Credit Bar */}
        <div className="mt-8 flex flex-col items-centre justify-between gap-3 border-t border-white/15 pt-6 text-xs text-[#c6d6f6] sm:flex-row sm:items-center">
          <p>&copy; {currentYear} MUKTIVA. All rights reserved.</p>
          {/* <p>
            Designed &amp; Developed by{' '}
            <span className="font-semibold text-white">Hunchmind Groups</span>
          </p> */}
        </div>
      </div>
    </footer>
  );
}
