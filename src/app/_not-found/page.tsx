import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found">
      <h1>This page isn&apos;t in the library.</h1>
      <p>The address may be outdated, or the page may have moved.</p>
      <Link className="button button-primary" href="/">Return home</Link>
    </main>
  );
}