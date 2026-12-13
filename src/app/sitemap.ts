import type { MetadataRoute } from "next";
import { listTutorialNames, tutorialCategories, tutorialPath } from "./lib/tutorial-catalog";
import { siteUrl } from "./lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const categories = await Promise.all(tutorialCategories.map(async (category) => ({
    category,
    names: await listTutorialNames(category),
  })));
  return categories.flatMap(({ category, names }) => [
    { url: `${siteUrl}${tutorialPath(category)}` },
    ...names.map((name) => ({ url: `${siteUrl}${tutorialPath(category, name)}` })),
  ]);
}
