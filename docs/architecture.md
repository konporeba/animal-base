# How it is built

[← Back to the README](../README.md)

One Next.js app holds the screens and the API. PostgreSQL keeps the records, and S3-compatible storage keeps the files.

## How a photo is saved

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as API
  participant D as Database
  participant S as Storage
  B->>A: I want to add a photo
  A->>D: Fewer than 5 photos? Add a row
  A-->>B: A link for uploading, valid for 5 minutes
  B->>S: The file itself
```

## Decisions worth knowing

- **Files do not pass through the server.** The browser sends them straight to storage, with a link that soon expires. Only the small copies for the photo analysis go through it.
- **The place decides the status.** An animal moved to a clinic becomes "at a clinic" by itself, so the two cannot disagree.
- **An adoption is all or nothing.** Moving the animal and saving the new carer happen together, and an animal can have only one adoption.
- **Photos are made smaller before the analysis.** The browser shrinks them to 1024 pixels at most, which is faster and cheaper.
- **Claude suggests, a person saves.** Its answer has to be a cat or a dog in the agreed form. Anything else becomes a clear message.
- **Every API address is locked** except sign-in. `src/middleware.ts` checks the token, which is valid for 7 days. Places and accounts also need the administrator role.

## Data

| Table          | What it holds                                                     |
| -------------- | ----------------------------------------------------------------- |
| `Animal`       | The record itself                                                 |
| `Photo`        | Links to photos, at most 5 for an animal                          |
| `Document`     | Links to files, with their names                                  |
| `Adoption`     | The new carer, one for an animal                                  |
| `Location`     | Foundations, shelters, foster homes, clinics, and one for adopted |
| `User`         | Accounts, with a role                                             |
| `UserLocation` | Which places a person has chosen                                  |

Photos, documents and the adoption go away together with their animal. The files themselves stay in storage.

## Where things are

| Part                                 | Where                                                       |
| ------------------------------------ | ----------------------------------------------------------- |
| Screens                              | `src/app/`                                                  |
| API                                  | `src/app/api/`                                              |
| Photo analysis                       | `src/app/api/animals/analyze-photo/route.ts`                |
| Check of the token                   | `src/middleware.ts`                                         |
| Requests with the token added        | `src/lib/api.ts`                                            |
| Database and storage connections     | `src/lib/prisma.ts`, `src/lib/s3.ts`                        |
| Polish names of statuses and origins | `src/types/enums.ts`                                        |
| Tables                               | `prisma/schema.prisma`                                      |
| First places                         | `prisma/seed-locations.ts`, `prisma/create-shelter.ts`      |
| Colours and shared styles            | `src/app/globals.css`                                       |

Conventions for working on the code are in [CLAUDE.md](../CLAUDE.md).
