# CLAUDE.md - AnimalBase

## Project Overview

AnimalBase is a full-stack web application for Polish animal rescue organizations (shelters, foster homes, veterinary foundations) to manage animal records, adoptions, healthcare, photos, and documents. All UI text is in Polish.

## Tech Stack

- **Framework:** Next.js 14 (App Router) with React 18
- **Language:** TypeScript 5 (strict mode)
- **Styling:** Tailwind CSS 3.4
- **Database:** PostgreSQL via Prisma 5 ORM
- **Auth:** JWT (jsonwebtoken for signing, jose for Edge-compatible verification)
- **File Storage:** S3-compatible (AWS SDK v3, presigned URLs)
- **Validation:** Zod
- **Charts:** Recharts
- **Icons:** Lucide React
- **Excel Export:** xlsx

## Commands

```bash
npm run dev          # Start dev server (binds 0.0.0.0)
npm run build        # prisma generate && next build
npm run start        # Start production server
npm run lint         # Run ESLint (next lint)
npm run postinstall  # prisma generate (runs automatically)
```

There is no test framework configured. No test runner or test scripts exist.

## Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API routes (REST endpoints)
│   │   ├── auth/          # /api/auth/register, /api/auth/login
│   │   ├── animals/       # /api/animals CRUD + /[id]/adopt, /[id]/upload-url
│   │   ├── documents/     # /api/documents/[id] (DELETE)
│   │   ├── photos/        # /api/photos/[id] (DELETE)
│   │   └── reporting/     # /api/reporting/dashboard, summary, export/excel
│   ├── animals/           # Animal pages ([id] detail, new form)
│   ├── dashboard/         # Main dashboard page
│   ├── login/             # Login page
│   ├── register/          # Registration page
│   ├── reporting/         # Reporting/analytics page
│   ├── layout.tsx         # Root layout
│   ├── page.tsx           # Landing page
│   └── globals.css        # Global styles
├── hooks/
│   └── useDebounce.ts     # Debounce hook (300ms search)
├── lib/
│   ├── api.ts             # authorizedFetch wrapper (adds JWT, handles 401)
│   ├── prisma.ts          # Prisma client singleton
│   └── s3.ts              # S3 client + presigned URL generation
├── types/
│   ├── index.ts           # TypeScript interfaces (Animal, Photo)
│   └── enums.ts           # Enum label mappings (Polish translations)
└── middleware.ts          # JWT auth middleware for all /api/* routes
prisma/
└── schema.prisma          # Database schema (models, enums, relations)
```

## Architecture

### Authentication Flow
1. User registers/logs in via `/api/auth/*` (unprotected routes)
2. Server returns JWT signed with `JWT_SECRET`
3. Client stores token in localStorage
4. `authorizedFetch` in `src/lib/api.ts` attaches Bearer token to requests
5. `src/middleware.ts` validates JWT on all `/api/*` routes (except `/api/auth/*`)
6. 401 responses redirect to login page

### File Upload Pattern (Presigned URLs)
1. Client requests presigned URL from `/api/animals/[id]/upload-url`
2. Server creates DB record (Photo/Document) and generates S3 presigned URL (5-min expiry)
3. Client uploads directly to S3
4. Photos limited to 5 per animal

### Database Models
- **User** - email/password authentication
- **Animal** - core entity with species, gender, origin, status enums
- **Photo** - S3 file references, belongs to Animal (cascade delete)
- **Document** - S3 file references with fileName, belongs to Animal (cascade delete)
- **Adoption** - one-to-one with Animal, stores adopter contact info + agreement file

### Enums (Prisma)
- **Species:** DOG, CAT
- **Gender:** MALE, FEMALE
- **Origin:** FOUND, INTERVENTION, VET, RETURN
- **Status:** ADOPTION, FOSTER_HOME, FOUNDATION, VETERINARY_CLINIC

## Environment Variables

```
DATABASE_URL=           # PostgreSQL connection string (pooled)
DIRECT_URL=             # PostgreSQL direct connection (for migrations)
JWT_SECRET=             # Secret key for JWT signing/verification
S3_REGION=              # S3 region
S3_ENDPOINT=            # S3 endpoint URL
S3_ACCESS_KEY=          # S3 access key
S3_SECRET_KEY=          # S3 secret key
S3_BUCKET_NAME=         # S3 bucket name
S3_FORCE_PATH_STYLE=    # Set true for MinIO/non-AWS S3
```

## Code Conventions

- **Path aliases:** Use `@/*` which maps to `./src/*` (e.g., `import { prisma } from '@/lib/prisma'`)
- **API validation:** Use Zod schemas for request body validation in API routes
- **Error messages:** Polish language for user-facing messages
- **API responses:** Return JSON with `{ error: string }` on failure
- **Client components:** Mark with `'use client'` directive at top of file
- **Date formatting:** Use `toLocaleString('pl-PL')` for Polish dates
- **Cascade deletes:** Photos, Documents, and Adoptions cascade-delete with their Animal

## Key Patterns

- API routes use Next.js Route Handlers (export async function GET/POST/PUT/DELETE)
- Form validation via Zod with Polish error messages
- Prisma client instantiated as singleton in `src/lib/prisma.ts`
- S3 client configured in `src/lib/s3.ts` with support for non-AWS endpoints
- `authorizedFetch` in `src/lib/api.ts` wraps fetch with auth token injection
- Responsive design using Tailwind breakpoints (sm, md, lg)
- ESLint configured via next.js built-in eslint (no separate config file; config is in package.json via eslint-config-next)
