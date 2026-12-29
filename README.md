# Elkanemi Hall Maintenance

A website where residents of Elkanemi Hall report maintenance problems and follow them until they are fixed. It replaces a WhatsApp group where requests got lost.

**Status:** the resident side is built. The admin dashboard is next.

## What residents can do

- Register with a name, room number and email, then wait for an admin's approval
- Report a problem with a category, location, details and an optional photo
- See the status and history of their own requests, and cancel one while it is open

## Built with

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Supabase (database, login and photo storage), Zod, Vitest and Playwright.

## Run it on your computer

You need Node.js 22 or newer and [Docker](https://docs.docker.com/get-docker/), which runs a private copy of Supabase.

```sh
npm install
npx supabase start          # the first run downloads a few images
cp .env.example .env.local  # then paste in the publishable key printed above
npm run dev
```

Open http://127.0.0.1:3000 and register.

There is no admin screen yet, so approve yourself in the local Supabase dashboard at http://127.0.0.1:54323: open the `profiles` table and change `approval` to `approved`.

## Checks

| Command             | What it checks                                              |
| ------------------- | ----------------------------------------------------------- |
| `npm run typecheck` | Types                                                       |
| `npm run lint`      | Common mistakes                                             |
| `npm test`          | Form rules, and who can read or change what in the database |
| `npm run test:e2e`  | The main journeys in a real browser, at phone size          |

The last two need `npx supabase start` running. They only ever use the local database. Before the first browser test, run `npx playwright install chromium`.

## Where things are

| Path                  | What it holds                                             |
| --------------------- | --------------------------------------------------------- |
| `src/app`             | Pages. Each folder is a web address                       |
| `src/actions`         | Code that runs on the server when a form is sent          |
| `src/components`      | Shared buttons, fields and labels                         |
| `src/lib`             | Login checks, form rules, photo handling, Supabase client |
| `src/proxy.ts`        | Runs before each page and keeps the login fresh           |
| `supabase/migrations` | The database, as SQL: tables, triggers and access rules   |
| `docs/decisions.md`   | Why it was built this way                                 |

## Putting it online

1. Create a Supabase project and apply `supabase/migrations`.
2. In its Auth settings, turn off **Confirm email** (admin approval replaces it) and set the minimum password length to 8.
3. Import the repository into Vercel and set the two variables from `.env.example`.
