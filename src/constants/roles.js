export const USER_ROLES = {
  DSA: 'dsa',
  SUPER_ADMIN: 'super_admin',
  CUSTOMER: 'customer',
};

export function isPortalPathname(pathname = '/') {
  if (typeof pathname !== 'string') return false;
  return (
    pathname === '/dsa' ||
    pathname.startsWith('/dsa/') ||
    pathname === '/super-admin' ||
    pathname.startsWith('/super-admin/')
  );
}

export function isCustomerPortalPathname(pathname = '/') {
  if (typeof pathname !== 'string') return false;
  return pathname === '/customer' || pathname.startsWith('/customer/');
}
