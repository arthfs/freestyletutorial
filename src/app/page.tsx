"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getcontext } from "./context";

const categories = [
  { name: "Lower", note: "Lower-body tricks", href: "/tutorials/lower" },
  { name: "Upper", note: "Upper-body tricks", href: "/tutorials/upper" },
  { name: "Sit", note: "Sit-down tricks", href: "/tutorials/sit" },
];

export default function HomePage() {
  const { data: session, status } = useSession();
  const { user } = getcontext();
  const router = useRouter();

  useEffect(() => {
    if (status !== "loading" && !session) router.replace("/login");
  }, [session, status, router]);

  if (status === "loading" || !user) {
    return <main className="auth-message">Loading your freestyle library…</main>;
  }

  return (
    <main className="page-shell home-page">
      <section className="page-heading">
        <div className="home-intro">
          <h1 className="page-title">Learn your next trick, one step at a time.</h1>
          <p className="page-deck">
            Clear tutorials for beginners and improving freestylers. Every
            tutorial covers three simple steps in one video.
          </p>
        </div>
        <Link className="button button-primary" href="/tutorials/lower">
          Browse tutorials
        </Link>
      </section>

      <div className="home-columns">
        <section aria-labelledby="category-heading">
          <h2 className="section-title" id="category-heading">Choose a category</h2>
          <div className="home-category-list">
            {categories.map((category) => (
              <Link className="home-category" href={category.href} key={category.href}>
                <span className="home-category-name">{category.name}</span>
                <span className="home-category-note">{category.note}</span>
              </Link>
            ))}
          </div>
        </section>

        <aside>
          <div className="home-steps">
            <h2 className="section-title">Three steps in one video.</h2>
            <p>Watch the tutorial and follow the steps at your own pace.</p>
          </div>
          <nav className="home-links" aria-label="Your freestyle tools">
            <Link className="button-link" href="/progress-tracker">Your progress</Link>
            <Link className="button-link" href="/bookmarked">Saved tutorials</Link>
            <Link className="button-link" href="/glossary">Trick glossary</Link>
          </nav>
        </aside>
      </div>
    </main>
  );
}
