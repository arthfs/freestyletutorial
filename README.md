# LearnFreestyle

A web app for learning freestyle football (soccer freestyle) tricks, built with Next.js, TypeScript, and Firebase.

🔗 Live: [learnfreestyle.vercel.app](https://learnfreestyle.vercel.app)

## Features

- Structured freestyle football tutorials, broken down by trick and skill level
- Google OAuth sign-in for personalized progress tracking
- Firebase backend for user data and content storage
- Responsive UI built with Tailwind CSS

## Tech Stack

- **Framework:** Next.js (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Auth:** Firebase Authentication (Google OAuth)
- **Database:** Firebase Firestore
- **Deployment:** Vercel

## Getting Started

Clone the repo and install dependencies:

```bash
git clone https://github.com/arthfs/freestyletutorial.git
cd freestyletutorial
npm install
```

Set up your environment variables (create a `.env.local` file):

```
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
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
