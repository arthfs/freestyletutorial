---
version: 1
slug: "src-app-tutorials-dynamic-page-tsx"
primary_target: "src/app/tutorials/[...dynamic]/page.tsx"
related_targets: ["src/app/page.tsx","src/app/bookmarked/page.tsx","src/app/progress-tracker/page.tsx","src/app/settings/page.tsx","src/app/glossary/page.tsx","src/app/about/page.tsx","src/app/login/page.tsx","src/app/components/menu/page.tsx","src/app/components/request/page.tsx","src/app/layout.tsx"]
---

## Scope
App-wide visual redesign for the web app. The primary surface is a tutorial detail page; apply the same system to home, category library, progress, saved tutorials, glossary, tutorial requests, settings, about, and sign-in.

## Visitor and job
Beginners and improving freestyle footballers use the app to learn tricks through clear tutorials and track their practice.

## Product truth
The creator's story is accurate. Each tutorial is one video containing three simple steps, not separate videos or independently selectable steps. Preserve existing authentication, video tutorials, likes, comments, bookmarks, completion tracking, progress, glossary, tutorial requests, and profile settings. Do not invent trick names, lesson content, timestamps, testimonials, or learner outcomes.

## Direction contract

THESIS: Teach one trick through a clear three-step lesson, not an anonymous video grid.

OWN-WORLD: An annotated training reference: unbleached ground, iron-black ink, one rubric-red accent, serif lesson titles, readable sans-serif copy, precise hairline rules, wide margins, and square controls. Keep standard web navigation and controls.

STORY: The learner chooses lower, upper, or sit, watches a single tutorial video containing all three steps, then can like, save, comment, mark it complete, or return to progress.

FIRST VIEWPORT: Standard app navigation and a clear category breadcrumb; a wide video player in the main column; a narrow informational numbered margin rail and clear indication that all three steps are in the video; bookmark/completion actions near the video; comments below the fold.

FORM: User-selected “Annotated Training Reference” sketch from the first direction hand, based on `rw-centre-rail-reference-setting`; seed:fec7265f5ebbc291.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
