// src/middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const SECRET_KEY = new TextEncoder().encode(process.env.JWT_SECRET);

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow auth routes to be accessed without a token
  if (pathname.startsWith('/api/auth/')) {
    return NextResponse.next();
  }

  // For all other API routes, verify the JWT
  const authHeader = req.headers.get('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return new NextResponse(
      JSON.stringify({ error: 'Authorization header missing or invalid' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const token = authHeader.split(' ')[1];

  try {
    // Verify the token using 'jose' which is compatible with Edge runtime
    await jwtVerify(token, SECRET_KEY);
    
    // If token is valid, proceed to the API route
    return NextResponse.next();

  } catch (error) {
    console.error('JWT Verification Error:', error);
    return new NextResponse(
      JSON.stringify({ error: 'Invalid or expired token' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

// See "Matching Paths" below to learn more
export const config = {
  matcher: '/api/:path*',
};
