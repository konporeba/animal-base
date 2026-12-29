# Running it

[← Back to the README](../README.md)

You need Node.js 22, a PostgreSQL database and storage that works like Amazon S3. A key for the [Claude API](https://docs.claude.com/) is needed only for the photo analysis.

## Setting up

**1. Get the code**

```bash
git clone https://github.com/konporeba/animal-base.git
cd animal-base
npm install
```

**2. Create `.env`** in the main folder:

```env
# Database: pooled address for the app, direct one for changes to tables
DATABASE_URL=postgresql://user:password@host:5432/animalbase?pgbouncer=true
DIRECT_URL=postgresql://user:password@host:5432/animalbase

# Signs the sign-in tokens: a long, random text
JWT_SECRET=

# Storage
S3_REGION=eu-central-1
S3_ENDPOINT=https://s3.eu-central-1.amazonaws.com
S3_ACCESS_KEY=
S3_SECRET_KEY=
S3_BUCKET_NAME=animalbase
S3_FORCE_PATH_STYLE=false

# Photo analysis (optional)
ANTHROPIC_API_KEY=
```

**3. Create the tables**

```bash
npx prisma db push
```

**4. Create the first account.** There is no sign-up, so the first one is added by hand:

```bash
node --env-file=.env -e "
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
new PrismaClient().user.create({ data: {
  email: 'you@example.com', name: 'Your name', password: bcrypt.hashSync('a-long-password', 10)
} }).then((user) => { console.log('Created', user.email); process.exit(); });
"
```

**5. Create the first places**

```bash
npx tsx prisma/seed-locations.ts
npx tsx prisma/create-shelter.ts
```

The first command adds a foundation, a foster home, a clinic and the place for adopted animals, and makes the oldest account an administrator. The second adds a shelter.

**6. Start it**

```bash
npm run dev
```

Open http://localhost:3000 and sign in. You can add more people and places under _Konfiguracja_.

## Storage

- **Uploads come from the browser,** so the bucket's CORS rules have to allow `PUT` from the address of the app.
- **Photos and documents are opened by their plain address,** so the app expects files that can be read without signing in. Take care with documents that hold personal data.
- **Outside Amazon,** set `S3_FORCE_PATH_STYLE=true` if your storage needs it (MinIO does), and add its host to `images.remotePatterns` in `next.config.mjs`. Otherwise photos do not show.

## Putting it live

`netlify.toml` has the settings for Netlify. Add the variables from `.env` in its dashboard, except those you do not use.

## Commands

| Command         | What it does                                 |
| --------------- | -------------------------------------------- |
| `npm run dev`   | Starts the app for development               |
| `npm run build` | Prepares Prisma and builds the app           |
| `npm run start` | Starts the built app                         |
| `npm run lint`  | Checks the code                              |
