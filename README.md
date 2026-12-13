# LearnFreestyle

Freestyle is a Next.js application for freestyle football tutorials and progress tracking.

Live: [learnfreestyle.vercel.app](https://learnfreestyle.vercel.app)

## Features

- Freestyle football tutorials organized by category
- Google OAuth sign-in for personalized progress tracking
- Firebase backend for user data and content storage
- Responsive UI built with Tailwind CSS

## Tech Stack

- **Framework:** Next.js (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Auth:** NextAuth (Google OAuth)
- **Database:** Firebase Firestore
- **Deployment:** Vercel

## Firestore server access

The browser accesses Firestore through the authenticated `/api/data` route. The
Firestore rules in this repository deny all client SDK access when deployed;
the server uses Firebase Admin and its Google Cloud IAM identity instead.

On Vercel, configure these **server-only** environment variables:

- `FIREBASE_SERVICE_ACCOUNT_JSON`: the complete JSON for a dedicated Google
  Cloud service account with the minimum Firestore permissions needed by the app.
  Its project ID must match `NEXT_PUBLIC_PROJECT_ID`. Never commit or share it.
- `COMMENT_SIGNING_SECRET`: a new, random secret of at least 32 characters.
  It authenticates ownership of comments created after the migration. Keep it
  stable: changing it makes existing signed comments read-only.

To configure Vercel:

1. In Google Cloud, create a dedicated service account in the Firebase project
   and give it Firestore data read/write permissions. The Cloud Datastore User
   role is one option, but grants access across the database; use a narrower
   custom role where practical.
2. Create a JSON key for that account and add the entire JSON as
   `FIREBASE_SERVICE_ACCOUNT_JSON` in the Vercel project's server environment.
   Treat the key as a password; never commit it or paste it into chat.
3. Generate a new signing secret locally with
   `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
   and add it as `COMMENT_SIGNING_SECRET` in Vercel. Do not share the output.
4. Configure the existing Firebase and NextAuth variables, deploy, and test
   sign-in, profiles, tutorials, comments, bookmarks, and progress.

Locally, Firebase Admin can alternatively use Application Default Credentials.
NextAuth and Firebase's existing environment variables are still required.
See `src/app/firebase.tsx` and `src/auth.ts` for their names.

## Search visibility

Tutorial category pages and tutorial previews are public and server-rendered.
Their titles come from the existing Storage catalog; videos, comments, and
personal actions still require authentication through `/api/data`. The
dynamic `/sitemap.xml` lists the category and tutorial preview URLs, and
`/robots.txt` points search engines to it. The canonical production origin is
defined in `src/app/lib/site.ts`; update it if the preferred domain changes.
The server identity needs permission to list tutorial objects for these pages
and the sitemap. If Storage is unavailable, the pages and sitemap report an
error rather than presenting an incomplete catalog.

Profiles are matched only by the authenticated Google subject (document ID);
profiles with other IDs require manual recovery. Existing comments without a
valid server signature are read-only. Profile changes made in other sessions
are refreshed every 15 seconds while the page is visible.

## Storage migration

Tutorial media is delivered through 15-minute signed URLs requested from the
authenticated server. A signed URL is a bearer link: anyone holding it can use
it until it expires. Profile pictures are uploaded server-side to paths scoped
to the signed-in user; uploads accept PNG, JPEG, GIF, or WebP up to 2 MiB.
Legacy pictures are unlinked rather than deleted because their ownership cannot
be verified.

The service account also needs bucket-scoped permission to list, read, create,
and delete Storage objects. A bucket-scoped `Storage Object User` role is one
option. The JSON service account key above is also used to sign URLs. If using
Application Default Credentials instead, the identity must be able to sign
URLs as well as access the bucket.

**Transition:** `storage.rules` currently denies client writes but preserves the
old time-limited client reads. Consequently the bucket is not yet private, and
previous Firebase download-token URLs can still work independently of rules.
After deploying this code and verifying signed-in media playback and profile
pictures, change client reads to deny and revoke the existing download tokens.
Revocation breaks old shared links and should be coordinated and verified
separately. Do not remove legacy objects solely based on their filenames.

Run `npm test` for the data-route authorization tests, or
`node --test tests\data-route.test.cjs` to run that test file on Windows.
## Getting Started

Clone the repo and install dependencies:

```bash
git clone https://github.com/arthfs/freestyletutorial.git
cd freestyletutorial
npm install
```

Set up your environment variables (create a `.env.local` file):

```
NEXT_PUBLIC_API_KEY=
NEXT_PUBLIC_AUTH_DOMAIN=
NEXT_PUBLIC_PROJECT_ID=
NEXT_PUBLIC_STORAGE_BUCKET=
NEXT_PUBLIC_MESSAGING_SENDER_ID=
NEXT_PUBLIC_APP_ID=
NEXT_PUBLIC_MEASUREMENT_ID=
NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_KEY=
AUTH_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
FIREBASE_SERVICE_ACCOUNT_JSON=
COMMENT_SIGNING_SECRET=
```

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view it locally.

## Deployment

Deployed on [Vercel](https://vercel.com). Pushes to `main` trigger an automatic build and deploy.

## License

MIT
