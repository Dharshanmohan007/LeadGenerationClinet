export const USER_ROLES = {
  DSA: 'dsa',
  SUPER_ADMIN: 'super_admin',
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
