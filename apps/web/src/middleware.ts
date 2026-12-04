import { NextResponse, type NextRequest } from 'next/server';

/**
 * Sends visitors without a session to sign-in before any signed-in page renders.
 * This only checks that the session cookie exists; the API still checks every request,
 * and an expired session is caught there (401 → sign-in) by the API client.
 */
export function middleware(req: NextRequest) {
  const hasSession = req.cookies.has('__Host-sid') || req.cookies.has('sid');
  if (hasSession) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = '/login';
  url.search = `?next=${encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/onboarding/:path*', '/w/:path*', '/f/:path*', '/account/:path*', '/firm/:path*'],
};
