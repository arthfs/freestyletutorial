const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const ts = require("typescript");

const objects = [
  "tutorials/lower/around the world.mp4",
  "tutorials/lower/around the world.png",
  "tutorials/lower/nested/private.mp4",
  "tutorials/upper/stall.mp4",
];
let failStorage = false;

function load(relativePath, mocks) {
  const source = readFileSync(join(__dirname, "..", relativePath), "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const moduleUnderTest = { exports: {} };
  const mockedRequire = (name) => Object.hasOwn(mocks, name) ? mocks[name] : require(name);
  new Function("require", "module", "exports", code)(mockedRequire, moduleUnderTest, moduleUnderTest.exports);
  return moduleUnderTest.exports;
}

const catalog = load("src/app/lib/tutorial-catalog.ts", {
  "server-only": {},
  react: { cache: (fn) => fn },
  "./firebase-admin": {
    adminBucket: () => ({
      async getFiles({ prefix }) {
        if (failStorage) throw new Error("Storage unavailable");
        return [objects.filter((name) => name.startsWith(prefix)).map((name) => ({ name }))];
      },
    }),
  },
});
const site = { siteUrl: "https://learnfreestyle.vercel.app" };
const sitemap = load("src/app/sitemap.ts", {
  "./lib/tutorial-catalog": catalog,
  "./lib/site": site,
}).default;
const page = load("src/app/tutorials/[...dynamic]/page.tsx", {
  "@/app/lib/tutorial-catalog": catalog,
  "next/link": { __esModule: true, default: ({ children, ...props }) => React.createElement("a", props, children) },
  "next/navigation": { notFound: () => { throw new Error("NOT_FOUND"); } },
  "./tutorial-view": { __esModule: true, default: ({ children }) => children },
});

test("catalog and sitemap include only direct tutorial videos with encoded URLs", async () => {
  assert.deepEqual(await catalog.listTutorialNames("lower"), ["around the world"]);
  const entries = await sitemap();
  assert.ok(entries.some(({ url }) => url === `${site.siteUrl}/tutorials/lower/around%20the%20world`));
  assert.ok(entries.some(({ url }) => url === `${site.siteUrl}/tutorials/sit`));
  assert.equal(entries.some(({ url }) => url.includes("nested") || url.endsWith(".png")), false);
});

test("preview renders the actual tutorial title and canonical metadata without exposing media", async () => {
  const params = Promise.resolve({ dynamic: ["lower", "around%20the%20world"] });
  const metadata = await page.generateMetadata({ params });
  assert.equal(metadata.alternates.canonical, "/tutorials/lower/around%20the%20world");
  assert.match(metadata.title, /around the world/i);
  const html = renderToStaticMarkup(await page.default({ params }));
  assert.match(html, /Around the world tutorial/);
  assert.match(html, /one video/);
  assert.match(html, /Sign in to watch/);
  assert.doesNotMatch(html, /<video|signed\.example|comments/i);
});

test("unknown tutorials return not found and storage failures are not hidden", async () => {
  await assert.rejects(page.default({ params: Promise.resolve({ dynamic: ["lower", "missing"] }) }), /NOT_FOUND/);
  failStorage = true;
  try {
    await assert.rejects(sitemap(), /Storage unavailable/);
  } finally {
    failStorage = false;
  }
});
