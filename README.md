# AnimalBase

A full-stack web application for Polish animal rescue organizations — shelters, foster homes, and veterinary foundations — to manage animal records, adoptions, healthcare, photos, and documents.

> All UI text is in Polish.

## Features

- **Animal records** — full CRUD with species, gender, origin, health history, chip number, sterilization status, and distinguishing features
- **Photo management** — up to 5 photos per animal, uploaded directly to S3 via presigned URLs
- **AI photo analysis** — automatic animal description generation from photos using Claude AI
- **Document management** — attach files (vet cards, agreements, etc.) to each animal
- **Adoption tracking** — record adopter contact details and upload the adoption agreement
- **Location management** — manage shelters, foster homes, foundations, and vet clinics; assign animals and users to locations
- **Reporting & analytics** — dashboard charts (Recharts) and Excel export
- **User management** — role-based access (ADMIN / USER), user–location assignments
- **JWT authentication** — register/login flow, token stored in localStorage, Edge-compatible middleware

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript 5 (strict) |
| Styling | Tailwind CSS 3.4 |
| Database | PostgreSQL via Prisma 5 |
| Auth | JWT (`jsonwebtoken` + `jose` for Edge) |
| File storage | S3-compatible (AWS SDK v3, presigned URLs) |
| AI | Anthropic Claude (photo analysis) |
| Validation | Zod |
| Charts | Recharts |
| Excel export | xlsx |
| Icons | Lucide React |
| Deployment | Netlify (Next.js plugin) |

## Prerequisites

- Node.js 18+
- PostgreSQL database (direct + pooled connection URLs)
- S3-compatible object storage (AWS S3, MinIO, Cloudflare R2, etc.)
- Anthropic API key (for AI photo analysis)

## Getting Started

### 1. Clone and install

```bash
git clone <repo-url>
cd animalbase
npm install
```

### 2. Configure environment variables

Create a `.env` file in the project root:

```env
# Database
DATABASE_URL=postgresql://user:password@host:5432/animalbase?pgbouncer=true
DIRECT_URL=postgresql://user:password@host:5432/animalbase

# Auth
JWT_SECRET=your-secret-key

# S3-compatible storage
S3_REGION=eu-central-1
S3_ENDPOINT=https://s3.amazonaws.com
S3_ACCESS_KEY=your-access-key
S3_SECRET_KEY=your-secret-key
S3_BUCKET_NAME=animalbase
S3_FORCE_PATH_STYLE=false   # set true for MinIO

# AI (Anthropic)
ANTHROPIC_API_KEY=your-anthropic-key
```

### 3. Run database migrations

```bash
npx prisma migrate deploy
```

### 4. Start the development server

```bash
npm run dev
```

The app will be available at `http://localhost:3000`.

## Scripts

```bash
npm run dev        # Start dev server (binds 0.0.0.0)
npm run build      # prisma generate + next build
npm run start      # Start production server
npm run lint       # Run ESLint
```

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── auth/              # POST /api/auth/register, /api/auth/login
│   │   ├── animals/           # CRUD + adopt + upload-url + analyze-photo
│   │   ├── locations/         # CRUD for locations
│   │   ├── documents/         # DELETE /api/documents/[id]
│   │   ├── photos/            # DELETE /api/photos/[id]
│   │   ├── reporting/         # Dashboard stats, summary, Excel export
│   │   ├── user/              # Profile, password, user–location assignments
│   │   └── admin/             # User management (ADMIN only)
│   ├── animals/               # Animal list, detail page, new animal form
│   ├── dashboard/             # Main dashboard
│   ├── locations/             # Location management
│   ├── reporting/             # Analytics page
│   ├── settings/              # User settings
│   └── login/                 # Login page
├── components/
│   └── LocationTypeBadge.tsx
├── hooks/
│   └── useDebounce.ts         # 300 ms debounced search
├── lib/
│   ├── api.ts                 # authorizedFetch (attaches JWT, handles 401)
│   ├── prisma.ts              # Prisma singleton
│   ├── s3.ts                  # S3 client + presigned URL helpers
│   └── age.ts                 # Age calculation utilities
├── types/
│   ├── index.ts               # TypeScript interfaces
│   └── enums.ts               # Polish enum label mappings
└── middleware.ts              # JWT validation for all /api/* routes
prisma/
└── schema.prisma
```

## Database Models

| Model | Description |
|---|---|
| `User` | Email/password auth, role (ADMIN/USER) |
| `Animal` | Core entity — species, gender, origin, status, health history |
| `Photo` | S3 references, max 5 per animal (cascade delete) |
| `Document` | S3 file references with filename (cascade delete) |
| `Adoption` | One-to-one with Animal, stores adopter info + agreement |
| `Location` | Shelter / foster home / foundation / vet clinic |
| `UserLocation` | Many-to-many: users assigned to locations |

## File Upload Flow

1. Client requests a presigned URL from `POST /api/animals/[id]/upload-url`
2. Server creates the DB record (Photo or Document) and returns a 5-minute S3 presigned URL
3. Client uploads the file directly to S3 — the server never proxies file data

## Deployment

The project includes `@netlify/plugin-nextjs` for one-click Netlify deployment. Set all environment variables in the Netlify dashboard before deploying.

For other platforms (Vercel, Railway, etc.) no extra configuration is needed beyond the environment variables listed above.

## License

Private — all rights reserved.
