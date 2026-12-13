import "server-only";

import { cache } from "react";
import { adminBucket } from "./firebase-admin";

export const tutorialCategories = ["lower", "upper", "sit"] as const;
export type TutorialCategory = (typeof tutorialCategories)[number];

export function isTutorialCategory(value: string): value is TutorialCategory {
  return tutorialCategories.some((category) => category === value);
}

export function isTutorialName(name: string): boolean {
  return name.length > 0 && name.length <= 160 && name !== "." && name !== ".." &&
    !name.includes("/") && !/[\u0000-\u001f]/.test(name);
}

export function decodeTutorialName(name: string): string | null {
  try {
    const decoded = decodeURIComponent(name);
    return isTutorialName(decoded) ? decoded : null;
  } catch {
    return null;
  }
}

export function tutorialPath(category: TutorialCategory, name?: string): string {
  return `/tutorials/${category}${name === undefined ? "" : `/${encodeURIComponent(name)}`}`;
}

export const listTutorialNames = cache(async (category: TutorialCategory): Promise<string[]> => {
  const prefix = `tutorials/${category}/`;
  const [files] = await adminBucket().getFiles({ prefix });
  return files.map((file) => file.name.slice(prefix.length))
    .filter((name) => name.endsWith(".mp4"))
    .map((name) => name.slice(0, -4))
    .filter(isTutorialName)
    .sort((a, b) => a.localeCompare(b));
});
