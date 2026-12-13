export const SITE_ORIGIN = 'https://lead-generation-clinet.vercel.app';

export const STATIC_PUBLIC_HTML_ROUTES = [
  '/apply',
  '/privacy-policy',
  '/terms-and-conditions',
  '/cookie-policy',
  '/accessibility',
  '/acceptable-use',
];

export const ROUTE_METADATA = {
  '/': {
    title: 'MUKTIVA | Personal Loan Enquiry & Options in India',
    description:
      'MUKTIVA — Freedom Begins With Financial Clarity. Submit a personal loan enquiry from ₹1 lakh to ₹20 lakh in India through a simple, transparent three-step process.',
    canonicalPath: '/',
    robots: 'index, follow',
    indexable: true,
  },
  '/apply': {
    title: 'Personal Loan Enquiry Form — Apply in 3 Steps | MUKTIVA',
    description:
      'Submit a free, voluntary personal loan enquiry from ₹1 lakh to ₹20 lakh on MUKTIVA. No PAN, Aadhaar, or bank credentials required at initial enquiry stage.',
    canonicalPath: '/apply',
    robots: 'index, follow',
    indexable: true,
  },
  '/application-success': {
    title: 'Enquiry Submitted | MUKTIVA',
    description:
      'Confirmation screen displaying your official MUKTIVA personal loan enquiry reference ID.',
    canonicalPath: '/application-success',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/privacy-policy': {
    title: 'Privacy Policy & Data Protection | MUKTIVA',
    description:
      'Learn how MUKTIVA handles your personal loan enquiry details, privacy rights, consent controls, Google Analytics 4, and optional Meta Pixel advertising preferences.',
    canonicalPath: '/privacy-policy',
    robots: 'index, follow',
    indexable: true,
  },
  '/terms-and-conditions': {
    title: 'Terms and Conditions | MUKTIVA',
    description:
      'Read the MUKTIVA platform terms and conditions, non-lender enquiry disclaimer, accuracy requirements, and zero enquiry fee policy.',
    canonicalPath: '/terms-and-conditions',
    robots: 'index, follow',
    indexable: true,
  },
  '/cookie-policy': {
    title: 'Cookie & Tracking Preferences Policy | MUKTIVA',
    description:
      'Detailed disclosure of essential storage, Google Analytics 4 measurement, and optional consent-gated Meta Pixel advertising cookies on MUKTIVA.',
    canonicalPath: '/cookie-policy',
    robots: 'index, follow',
    indexable: true,
  },
  '/accessibility': {
    title: 'Accessibility Statement (WCAG 2.2 AA) | MUKTIVA',
    description:
      'MUKTIVA accessibility statement detailing WCAG 2.2 Level AA measures, keyboard navigation, screen-reader support, and accessibility feedback contact.',
    canonicalPath: '/accessibility',
    robots: 'index, follow',
    indexable: true,
  },
  '/acceptable-use': {
    title: 'Acceptable Use Policy & Copyright Notice | MUKTIVA',
    description:
      'Acceptable use guidelines, prohibited automated abuse or false enquiries, and copyright / DMCA contact notice for the MUKTIVA website.',
    canonicalPath: '/acceptable-use',
    robots: 'index, follow',
    indexable: true,
  },
  '/dsa/login': {
    title: 'DSA Partner Sign In | MUKTIVA',
    description: 'Sign in to the MUKTIVA DSA Partner Portal.',
    canonicalPath: '/dsa/login',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/dsa/signup': {
    title: 'DSA Partner Registration | MUKTIVA',
    description: 'Request a MUKTIVA DSA Partner Portal account.',
    canonicalPath: '/dsa/signup',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/dsa/forgot-password': {
    title: 'DSA Forgot Password | MUKTIVA',
    description: 'Reset your MUKTIVA DSA Partner Portal password.',
    canonicalPath: '/dsa/forgot-password',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/dsa/dashboard': {
    title: 'DSA Dashboard | MUKTIVA',
    description: 'MUKTIVA DSA Partner enquiry dashboard.',
    canonicalPath: '/dsa/dashboard',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/dsa/enquiries/website': {
    title: 'Website Enquiries | MUKTIVA',
    description: 'MUKTIVA DSA Website Enquiries workspace.',
    canonicalPath: '/dsa/enquiries/website',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/dsa/enquiries/cibil': {
    title: 'CIBIL Enquiries | MUKTIVA',
    description: 'MUKTIVA DSA CIBIL Enquiries workspace.',
    canonicalPath: '/dsa/enquiries/cibil',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/dsa/enquiries/bank-rejected': {
    title: 'Bank Rejected Enquiries | MUKTIVA',
    description: 'MUKTIVA DSA Bank Rejected Enquiries workspace.',
    canonicalPath: '/dsa/enquiries/bank-rejected',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/dsa/enquiries/manual': {
    title: 'Manual Enquiry | MUKTIVA',
    description: 'MUKTIVA DSA Manual Enquiry workspace.',
    canonicalPath: '/dsa/enquiries/manual',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/dsa/enquiries/deleted': {
    title: 'Deleted Enquiry | MUKTIVA',
    description: 'MUKTIVA DSA Deleted Enquiry recovery and deletion workspace.',
    canonicalPath: '/dsa/enquiries/deleted',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/dsa/notifications': {
    title: 'DSA Notifications | MUKTIVA',
    description: 'MUKTIVA DSA Partner notifications.',
    canonicalPath: '/dsa/notifications',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/dsa/profile': {
    title: 'DSA Profile & Settings | MUKTIVA',
    description: 'MUKTIVA DSA Partner profile and notification settings.',
    canonicalPath: '/dsa/profile',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/super-admin/login': {
    title: 'Super Admin Sign In | MUKTIVA',
    description: 'Restricted sign in for MUKTIVA Super Admin portal.',
    canonicalPath: '/super-admin/login',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/super-admin/dashboard': {
    title: 'Super Admin Dashboard | MUKTIVA',
    description: 'MUKTIVA Super Admin security and operations overview.',
    canonicalPath: '/super-admin/dashboard',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/super-admin/audit-logs': {
    title: 'Super Admin Audit Logs | MUKTIVA',
    description: 'MUKTIVA Super Admin security audit logs.',
    canonicalPath: '/super-admin/audit-logs',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/super-admin/login-history': {
    title: 'Super Admin Login History | MUKTIVA',
    description: 'MUKTIVA Super Admin login and session history.',
    canonicalPath: '/super-admin/login-history',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/super-admin/enquiries': {
    title: 'Super Admin Enquiries | MUKTIVA',
    description: 'MUKTIVA Super Admin enquiry management.',
    canonicalPath: '/super-admin/enquiries',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/super-admin/admins': {
    title: 'DSA & Admin Accounts | MUKTIVA',
    description: 'MUKTIVA Super Admin account management.',
    canonicalPath: '/super-admin/admins',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/super-admin/profile': {
    title: 'Super Admin Profile | MUKTIVA',
    description: 'MUKTIVA Super Admin profile settings.',
    canonicalPath: '/super-admin/profile',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/customer/login': {
    title: 'Customer Portal Sign In | MUKTIVA',
    description: 'Verify your mobile number via OTP to track your MUKTIVA loan enquiry and Document Centre.',
    canonicalPath: '/customer/login',
    robots: 'noindex, nofollow',
    indexable: false,
  },
  '/customer/portal': {
    title: 'My Loan Applications | MUKTIVA',
    description: 'View your submitted MUKTIVA loan enquiries, status updates, and notifications.',
    canonicalPath: '/customer/portal',
    robots: 'noindex, nofollow',
    indexable: false,
  },
};

export const NOT_FOUND_METADATA = {
  title: '404 — Page Not Found | MUKTIVA',
  description: 'The requested page could not be found on MUKTIVA.',
  canonicalPath: null,
  robots: 'noindex, nofollow',
  indexable: false,
};

export function normalizeRoutePath(pathname = '/') {
  if (typeof pathname !== 'string' || !pathname.trim()) return '/';
  const cleaned = pathname.trim().replace(/\/+$/, '');
  return cleaned || '/';
}

export function getRouteMetadata(pathname = '/') {
  const normalized = normalizeRoutePath(pathname);
  if (ROUTE_METADATA[normalized]) {
    return {
      ...ROUTE_METADATA[normalized],
      canonicalUrl: `${SITE_ORIGIN}${ROUTE_METADATA[normalized].canonicalPath}`,
    };
  }
  if (normalized.startsWith('/dsa/reset-password/')) {
    return {
      title: 'DSA Reset Password | MUKTIVA',
      description: 'Create a new password for your MUKTIVA DSA Partner account.',
      canonicalPath: null,
      canonicalUrl: null,
      robots: 'noindex, nofollow',
      indexable: false,
    };
  }
  if (
    normalized.startsWith('/dsa/enquiries/') &&
    !['website', 'cibil', 'bank-rejected', 'manual', 'deleted'].includes(
      normalized.slice('/dsa/enquiries/'.length)
    )
  ) {
    return {
      title: 'Enquiry Details | MUKTIVA',
      description: 'MUKTIVA DSA enquiry details view.',
      canonicalPath: null,
      canonicalUrl: null,
      robots: 'noindex, nofollow',
      indexable: false,
    };
  }
  if (normalized.startsWith('/customer/applications/')) {
    return {
      title: 'Application Tracking & Document Centre | MUKTIVA',
      description: 'Track your MUKTIVA loan enquiry timeline and manage requested documents.',
      canonicalPath: null,
      canonicalUrl: null,
      robots: 'noindex, nofollow',
      indexable: false,
    };
  }
  return {
    ...NOT_FOUND_METADATA,
    canonicalUrl: null,
  };
}
