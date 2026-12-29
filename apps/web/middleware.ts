import { NextResponse, type NextRequest } from 'next/server';
import { hasAnyRole, homePathForRoles, type UserRole } from '@cm/shared';
import { SESSION_COOKIE_NAME } from '@/lib/auth';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(
  /\/+$/,
  '',
);

const ROUTE_ROLES: Array<{ prefix: string; roles: UserRole[] }> = [
  { prefix: '/admin', roles: ['ADMIN'] },
  { prefix: '/builder', roles: ['BUILDER'] },
  { prefix: '/dashboard', roles: ['CUSTOMER'] },
  { prefix: '/saved', roles: ['CUSTOMER'] },
  { prefix: '/messages', roles: ['CUSTOMER'] },
  { prefix: '/meetings', roles: ['CUSTOMER'] },
  { prefix: '/payments', roles: ['CUSTOMER'] },
];

function requiredRolesForPath(pathname: string): UserRole[] | null {
  const match = ROUTE_ROLES.find(
    ({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  return match ? match.roles : null;
}

export async function middleware(request: NextRequest): Promise<NextResponse> {
  const requiredRoles = requiredRolesForPath(request.nextUrl.pathname);
  if (!requiredRoles) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.redirect(new URL('/sign-in', request.url));
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      cache: 'no-store',
    });
  } catch {
    return NextResponse.next();
  }

  if (response.status === 401 || response.status === 403) {
    const redirect = NextResponse.redirect(new URL('/sign-in', request.url));
    redirect.cookies.delete(SESSION_COOKIE_NAME);
    return redirect;
  }

  if (!response.ok) return NextResponse.next();

  let roles: string[];
  try {
    const user = (await response.json()) as { roles?: unknown };
    roles = Array.isArray(user.roles)
      ? user.roles.filter((role): role is string => typeof role === 'string')
      : [];
  } catch {
    return NextResponse.next();
  }

  if (!hasAnyRole(roles, requiredRoles)) {
    return NextResponse.redirect(new URL(homePathForRoles(roles), request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/saved/:path*',
    '/messages/:path*',
    '/meetings/:path*',
    '/payments/:path*',
    '/builder/:path*',
    '/admin/:path*',
  ],
};
