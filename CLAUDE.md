# CLAUDE.md - AnimalBase

## Project Overview

AnimalBase is a full-stack web application for Polish animal rescue organizations (shelters, foster homes, veterinary foundations) to manage animal records, adoptions, healthcare, photos, and documents. All UI text is in Polish.

Where to read more: `docs/features.md` (what each screen does), `docs/architecture.md` (how it is built and why), `docs/running-it.md` (setup, first account, storage). **Update these when behaviour changes.**

## Tech Stack

- **Framework:** Next.js 14 (App Router) with React 18
- **Language:** TypeScript 5 (strict mode)
- **Styling:** Tailwind CSS 3.4
- **Database:** PostgreSQL via Prisma 5 ORM
- **Auth:** JWT (jsonwebtoken for signing, jose for Edge-compatible verification)
- **File Storage:** S3-compatible (AWS SDK v3, presigned URLs)
- **Validation:** Zod
- **Photo analysis:** Claude, through `@anthropic-ai/sdk`
- **Charts:** Recharts
- **Icons:** Lucide React
- **Excel Export:** xlsx
- **Hosting:** Netlify, Node 22 (`netlify.toml`)

## Commands

```bash
npm run dev          # Start dev server (binds 0.0.0.0)
npm run build        # prisma generate && next build
npm run start        # Start production server
npm run lint         # Run ESLint (next lint)
npm run postinstall  # prisma generate (runs automatically)
```

There is no test framework configured. No test runner or test scripts exist.

**The build does not check types** (`typescript.ignoreBuildErrors` in `next.config.mjs`), so run `npx tsc --noEmit` yourself after a change.

Database:

```bash
npx prisma db push                     # Apply prisma/schema.prisma to the database (there are no migrations)
npx tsx prisma/seed-locations.ts       # First places; makes the oldest account an administrator
npx tsx prisma/create-shelter.ts       # Adds a shelter
```

**Never run `prisma/migrate-location-types.ts`.** It was a one-off data change and deletes the `ADOPTION` location, which adopting an animal needs.

## Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API routes (REST endpoints)
│   │   ├── auth/          # login; register always answers 403 (sign-up is closed)
│   │   ├── animals/       # CRUD + /[id]/adopt, /[id]/upload-url, /analyze-photo
│   │   ├── locations/     # CRUD; changes are for administrators
│   │   ├── admin/users/   # Accounts; administrators only
│   │   ├── user/          # Own profile, password and chosen locations
│   │   ├── documents/     # /[id] (DELETE)
│   │   ├── photos/        # /[id] (DELETE)
│   │   └── reporting/     # dashboard, summary, export/excel
│   ├── animals/           # Animal pages ([id] detail, new form)
│   ├── dashboard/         # Main dashboard page
│   ├── locations/         # Places and accounts (administrators only)
│   ├── login/             # Login page
│   ├── reporting/         # Reporting/analytics page
│   ├── settings/          # Own profile, password and chosen places
│   ├── layout.tsx         # Root layout
│   ├── page.tsx           # Landing page
│   └── globals.css        # Global styles
├── components/            # Navigation, LocationTypeBadge
├── context/
│   └── ToastContext.tsx   # ToastProvider and useToast() for messages
├── hooks/
│   └── useDebounce.ts     # Debounce hook
├── lib/
│   ├── api.ts             # authorizedFetch wrapper (adds JWT, handles 401)
│   ├── age.ts             # Age in Polish from the birth date
│   ├── prisma.ts          # Prisma client singleton
│   └── s3.ts              # S3 client
├── types/
│   ├── index.ts           # TypeScript interfaces
│   └── enums.ts           # Enum label mappings (Polish translations)
└── middleware.ts          # JWT check for all /api/* routes
prisma/
├── schema.prisma          # Database schema (models, enums, relations)
└── *.ts                   # Seed scripts, see Commands
```

## Architecture

### Authentication and Roles
1. There is no sign-up. An administrator creates accounts (`/api/admin/users`); the first account is added by hand (`docs/running-it.md`)
2. `/api/auth/login` returns a JWT signed with `JWT_SECRET`, valid for 7 days
3. Client stores it in localStorage under `authToken`
4. `authorizedFetch` in `src/lib/api.ts` attaches the Bearer token and sends the person to `/login` on a 401
5. `src/middleware.ts` validates the JWT on all `/api/*` routes except `/api/auth/*`

The middleware checks only the token, **not the role**. A route for administrators must load the user and check `role === 'ADMIN'` itself, as `/api/locations` and `/api/admin/users` do. `isActive` is checked only at login, so a disabled account keeps working until its token expires.

### Locations and Status
- **The place decides the status.** When an animal is created or its `currentLocationId` changes, the API sets `status` from the type of the location (`VETERINARY` becomes `VETERINARY_CLINIC`, the others keep their name). Never set the two separately
- Adoption (`/api/animals/[id]/adopt`) moves the animal to the active `ADOPTION` location and creates the `Adoption` record in one transaction. Without such a location, adopting fails
- The location forms and API do not accept `SHELTER`; a shelter is added with `prisma/create-shelter.ts`

### Photo Analysis
`/api/animals/analyze-photo` sends up to 5 small photos to Claude and returns species, a suggested name, colour and features. It fills the form only; a person saves. Without `ANTHROPIC_API_KEY` it answers 503 and the rest of the app works.

### File Upload Pattern (Presigned URLs)
1. Client requests presigned URL from `/api/animals/[id]/upload-url`
2. Server creates DB record (Photo/Document) and generates S3 presigned URL (5-min expiry)
3. Client uploads directly to S3
4. Photos limited to 5 per animal

Files are opened by their plain URL, so they must be readable without signing in. Deleting a whole animal removes its records but **leaves its files in S3**.

### Database Models
- **User** - email/password authentication, with a role and `isActive`
- **Animal** - core entity with species, gender, origin, status enums
- **Photo** - S3 file references, belongs to Animal (cascade delete)
- **Document** - S3 file references with fileName, belongs to Animal (cascade delete)
- **Adoption** - one-to-one with Animal, stores adopter contact info (`agreementUrl` and `agreementKey` exist but no code uses them)
- **Location** - a place where animals stay, with a type
- **UserLocation** - places a user has chosen

### Enums (Prisma)
- **Species:** DOG, CAT
- **Gender:** MALE, FEMALE
- **Origin:** FOUND, INTERVENTION, VET, RETURN
- **Status:** ADOPTION, FOSTER_HOME, FOUNDATION, SHELTER, VETERINARY_CLINIC
- **LocationType:** FOUNDATION, SHELTER, FOSTER_HOME, VETERINARY, ADOPTION
- **UserRole:** ADMIN, USER

A new enum value also needs a Polish label in `src/types/enums.ts`.

## Environment Variables

```
DATABASE_URL=           # PostgreSQL connection string (pooled)
DIRECT_URL=             # PostgreSQL direct connection (used by prisma db push)
JWT_SECRET=             # Secret key for JWT signing/verification
S3_REGION=              # S3 region
S3_ENDPOINT=            # S3 endpoint URL
S3_ACCESS_KEY=          # S3 access key
S3_SECRET_KEY=          # S3 secret key
S3_BUCKET_NAME=         # S3 bucket name
S3_FORCE_PATH_STYLE=    # Set true for MinIO/non-AWS S3
ANTHROPIC_API_KEY=      # Photo analysis (optional)
```

**The repository is public.** Secrets belong only in `.env` and in Netlify's settings. Never commit credentials, notes with logins or server logs.

## Code Conventions

- **Path aliases:** Use `@/*` which maps to `./src/*` (e.g., `import prisma from '@/lib/prisma'`)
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
- S3 client configured in `src/lib/s3.ts` with support for non-AWS endpoints. `next/image` shows photos from `**.amazonaws.com` only; add another host to `images.remotePatterns` in `next.config.mjs`
- `authorizedFetch` in `src/lib/api.ts` wraps fetch with auth token injection
- Responsive design using Tailwind breakpoints (sm, md, lg)
- ESLint is configured in `.eslintrc.json` (`next/core-web-vitals`)
