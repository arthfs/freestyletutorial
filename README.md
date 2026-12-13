# Freestyle

Freestyle is a Next.js application for freestyle football tutorials and progress tracking.

## Firestore server access

The browser accesses Firestore through the authenticated `/api/data` route. The
deployed Firestore rules deny all client SDK access; the server uses Firebase
Admin and its Google Cloud IAM identity instead. Keep those rules in place.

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

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
