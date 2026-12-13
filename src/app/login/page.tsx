"use client";

import Image from "next/image";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

function returnToTutorial() {
  const callback = new URLSearchParams(window.location.search).get("callbackUrl");
  if (!callback || !callback.startsWith("/tutorials/") || /[\\\u0000-\u001f]/.test(callback)) return "/";
  const url = new URL(callback, window.location.origin);
  return url.origin === window.location.origin && url.pathname.startsWith("/tutorials/")
    ? url.pathname
    : "/";
}

export default function SignIn() {
  const router = useRouter();
  const { status } = useSession();
  const [error, setError] = useState(false);

  useEffect(() => {
    if (status === "authenticated") router.replace(returnToTutorial());
  }, [router, status]);

  const handleSignIn = async () => {
    setError(false);
    try {
      await signIn("google", { redirectTo: returnToTutorial() });
    } catch (cause) {
      console.error("Failed to start Google sign-in:", cause);
      setError(true);
    }
  };

  return (
    <main className="login-page">
      <section className="login-story" aria-label="About the tutorial library">
        <h1>Build your next trick one step at a time.</h1>
        <p>Learn each trick in one video with three simple steps.</p>
      </section>
      <section className="login-panel">
        <h2>Sign in to continue</h2>
        <p>Save tutorials and keep track of the tricks you have completed.</p>
        {error && (
          <p className="error-message" role="alert">
            Sign-in could not be started. Please try again.
          </p>
        )}
        <button className="login-button" type="button" onClick={handleSignIn}>
          <Image src="/google.png" alt="" width={26} height={26} />
          <span>Sign in with Google</span>
        </button>
      </section>
    </main>
  );
}
