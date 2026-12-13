import Link from "next/link";

export default function About() {
  return (
    <main className="page-shell">
      <header className="page-heading">
        <div>
          <h1 className="page-title">About Arthur</h1>
        </div>
      </header>
      <div className="about-layout">
        <div className="about-copy">
          <p className="about-lead">Hi, I&apos;m Arthur.</p>
          <p>
            I started freestyling in 2014, the year I finally landed my first
            ATW (Around the World). That trick was my white whale—I&apos;d
            wanted to master it for so long, and when I finally did, it
            ignited my passion for learning even more.
          </p>
          <p>
            Back then, freestylers were rare in my country, so I turned to the
            internet for tutorials, advice, and inspiration. Now, I&apos;m
            creating this website to make your journey easier than mine was.
            Whether you&apos;re just starting or leveling up your skills,
            I&apos;ll help you learn freestyle tricks the right way—no fluff,
            just progress.
          </p>
          <Link className="button button-primary" href="/tutorials/lower">
            Explore tutorials
          </Link>
        </div>
        <aside className="home-steps">
          <blockquote className="about-quote">
            “That trick was my white whale.”
          </blockquote>
          <p className="about-caption">
            The first ATW was the beginning of a longer freestyle journey.
          </p>
        </aside>
      </div>
    </main>
  );
}
