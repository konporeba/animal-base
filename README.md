<div align="center">

<img src="public/animal-base-sygnet-rounded.png" width="96" alt="">

# AnimalBase

**Every rescued animal, from the first photo to a new home, in one place.**

Records, health, photos, documents and adoptions for shelters, foundations,<br>
foster homes and vet clinics that work together.

[All features](docs/features.md) · [How it is built](docs/architecture.md) · [Running it](docs/running-it.md)

</div>

![The animals in your care as photo cards, with age and place, and filters on the left](docs/images/animals.webp)

<sub>The app is in Polish. The pictures show its real screens with a made-up foundation: every animal, person and number in them is an example.</sub>

## Why it exists

A rescued animal rarely stays in one place. It is found, goes to a vet, then to a foster home, and with luck to a family. Its story ends up in spreadsheets, chats, paper folders and someone's phone.

AnimalBase keeps that story together, so that **everyone who cares for an animal sees the same, current record**.

## From a photo to a new home

### 📸 1. Take a photo, and the form starts to fill itself in

Claude looks at up to five photos and suggests the species, a name, the colour of the coat and distinguishing features. What it filled in is marked "Auto". You check it and add the rest. [More](docs/features.md#adding-an-animal)

![Adding an animal: name, species and coat are filled in from the photo and marked Auto](docs/images/add.webp)

### 🩺 2. Keep one record while it is in care

Health, chip number, where it was found, notes, photos and documents. Move the animal to another place, and its status follows. Need it on paper for the vet? Print it as a PDF. [More](docs/features.md#the-record)

### 💛 3. Find it a home

Record who adopted it and how to reach them. The animal moves to "Adopted", and its whole history stays. [More](docs/features.md#adoption)

### 📊 And see how you are doing

How many animals came in, found a home or came back over the last 12 months, where they are now, and where they came from. Everything can be exported to Excel. [More](docs/features.md#reports)

![Reports: key numbers, and a chart of animals taken in, adopted and returned over 12 months](docs/images/reports.webp)

## In the shelter, on your phone

|                                                   Animals                                                    |                                                   The record                                                    |                                                Reports                                                |
| :----------------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------: |
| <img src="docs/images/phone-list.webp" width="240" alt="Animals on a phone, one photo card under another"> | <img src="docs/images/phone-card.webp" width="240" alt="The record of a dog on a phone: photo and documents"> | <img src="docs/images/phone-reports.webp" width="240" alt="The key numbers on a phone"> |

## Under the hood

```mermaid
flowchart LR
  app[App] -->|signed-in requests| api[API]
  api --> db[(PostgreSQL)]
  api -->|photos to look at| claude[Claude]
  claude -->|suggestions| api
  api -->|a link valid for 5 minutes| app
  app -->|photos and documents| s3[(File storage)]
```

| Part                 | Built with                                                                                                            |
| -------------------- | --------------------------------------------------------------------------------------------------------------------- |
| App and API          | [Next.js 14](https://nextjs.org/) and [React](https://react.dev/), in TypeScript                                      |
| Look                 | [Tailwind CSS](https://tailwindcss.com/), with charts by [Recharts](https://recharts.org/)                            |
| Database             | [PostgreSQL](https://www.postgresql.org/) with [Prisma](https://www.prisma.io/)                                       |
| Photos and documents | Amazon S3 or compatible storage                                                                                       |
| Photo analysis       | [Claude](https://www.anthropic.com/) by Anthropic                                                                     |
| Hosting              | [Netlify](https://www.netlify.com/)                                                                                   |

Files go straight from the browser to storage, so large photos never pass through the server. [How it is built](docs/architecture.md) has the details.

## Try it

Needs Node.js 22, a PostgreSQL database and S3-compatible storage.

```bash
npm install
npx prisma db push
npm run dev
```

[Running it](docs/running-it.md) covers the settings, the first account and the first places, which are needed before you can sign in.

## Licence

All rights reserved. The code is public to read, not to reuse.
