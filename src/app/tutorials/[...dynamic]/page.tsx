import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  isTutorialCategory,
  decodeTutorialName,
  listTutorialNames,
  tutorialCategories,
  tutorialPath,
} from "@/app/lib/tutorial-catalog";
import TutorialView from "./tutorial-view";

export const dynamic = "force-dynamic";
type Params = Promise<{ dynamic?: string[] }>;

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const parts = (await params).dynamic ?? [];
  const [category, rawName] = parts;
  const decodedName = rawName === undefined ? undefined : decodeTutorialName(rawName);
  if (!category || !isTutorialCategory(category) || parts.length > 2 ||
      (rawName !== undefined && decodedName === null)) {
    return { title: "Tutorial not found", robots: { index: false } };
  }
  const name = decodedName ?? undefined;
  const title = name ? `${capitalize(name)} tutorial` : `${capitalize(category)} freestyle tutorials`;
  const description = name
    ? `Learn ${name} with a freestyle football video tutorial broken down into three steps.`
    : `Explore ${category} freestyle football tutorials, each taught in one video with three steps.`;
  return {
    title,
    description,
    alternates: { canonical: tutorialPath(category, name ?? undefined) },
    openGraph: {
      title: `${title} | Freestyle`,
      description,
      url: tutorialPath(category, name ?? undefined),
      type: "website",
    },
  };
}

export default async function TutorialPage({ params }: { params: Params }) {
  const parts = (await params).dynamic ?? [];
  const [category, rawName] = parts;
  const decodedName = rawName === undefined ? undefined : decodeTutorialName(rawName);
  if (!category || !isTutorialCategory(category) || parts.length > 2 ||
      (rawName !== undefined && decodedName === null)) notFound();
  const name = decodedName ?? undefined;

  const names = await listTutorialNames(category);
  if (name !== undefined && !names.includes(name)) notFound();

  const preview = name ? (
    <main className="page-shell">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href={tutorialPath(category)}>{capitalize(category)} tutorials</Link>
      </nav>
      <header className="page-heading">
        <div>
          <h1 className="page-title">{capitalize(name)} tutorial</h1>
          <p className="page-deck">
            Learn this {category} freestyle football trick in one video, with the tutorial broken into three steps.
          </p>
        </div>
      </header>
      <section className="home-steps">
        <h2 className="section-title">Watch the tutorial</h2>
        <p>Sign in to watch the video, save this tutorial, and track your progress.</p>
        <Link className="button button-primary" href={`/login?callbackUrl=${encodeURIComponent(tutorialPath(category, name))}`}>
          Sign in to watch
        </Link>
      </section>
    </main>
  ) : (
    <main className="page-shell">
      <header className="page-heading">
        <div>
          <h1 className="page-title">{capitalize(category)} freestyle tutorials</h1>
          <p className="page-deck">Explore tricks taught in one video with three simple steps.</p>
        </div>
      </header>
      <nav className="category-tabs" aria-label="Tutorial categories">
        {tutorialCategories.map((item) => (
          <Link key={item} href={tutorialPath(item)} aria-current={item === category ? "page" : undefined}>
            {capitalize(item)}
          </Link>
        ))}
      </nav>
      {names.length ? (
        <ul className="home-category-list">
          {names.map((item) => (
            <li key={item}>
              <Link className="home-category" href={tutorialPath(category, item)}>
                <span className="home-category-name">{capitalize(item)}</span>
                <span className="home-category-note">View tutorial</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty-state">No tutorials here yet. Try another category or check back later.</p>
      )}
    </main>
  );

  const clientParams = Promise.resolve({
    dynamic: name === undefined ? [category] : [category, name],
  });
  return <TutorialView params={clientParams}>{preview}</TutorialView>;
}
