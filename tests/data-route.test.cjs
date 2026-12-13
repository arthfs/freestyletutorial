const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const ts = require("typescript");

const records = new Map();
const objects = new Map();
let session;
let nextId = 0;

function document(path) {
  return {
    path,
    id: path.slice(path.lastIndexOf("/") + 1),
    collection(name) { return collection(`${path}/${name}`); },
    async get() {
      const data = records.get(path);
      return { exists: data !== undefined, data: () => data };
    },
    async update(changes) {
      if (!records.has(path)) throw new Error("Missing document");
      records.set(path, { ...records.get(path), ...changes });
    },
    async delete() { records.delete(path); },
  };
}

function collection(path) {
  return {
    doc(id = `new-${++nextId}`) { return document(`${path}/${id}`); },
    async get() {
      const prefix = `${path}/`;
      return {
        docs: [...records.entries()].filter(([key]) =>
          key.startsWith(prefix) && !key.slice(prefix.length).includes("/")
        ).map(([key, data]) => ({ id: key.slice(prefix.length), data: () => data })),
      };
    },
    async add(data) { records.set(`${path}/new-${++nextId}`, data); },
  };
}

const db = {
  collection,
  async runTransaction(callback) {
    const tx = {
      get: (ref) => ref.get(),
      create: (ref, data) => { if (records.has(ref.path)) throw new Error("Already exists"); records.set(ref.path, data); },
      update: (ref, data) => { records.set(ref.path, { ...records.get(ref.path), ...data }); },
      delete: (ref) => { records.delete(ref.path); },
    };
    return callback(tx);
  },
};

const bucket = {
  file(path) {
    return {
      async save(bytes, options) { objects.set(path, { bytes, options }); },
      async exists() { return [objects.has(path)]; },
      async delete() { objects.delete(path); },
      async getSignedUrl(options) {
        assert.equal(options.action, "read");
        assert.ok(options.expires > Date.now() && options.expires <= Date.now() + 15 * 60 * 1000);
        return [`https://signed.example.test/${path}`];
      },
    };
  },
  async getFiles({ prefix }) {
    return [[...objects.keys()].filter((path) => path.startsWith(prefix)).map((name) => ({ name }))];
  },
};

const source = readFileSync(join(__dirname, "..", "src", "app", "api", "data", "route.ts"), "utf8");
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const moduleUnderTest = { exports: {} };
const mockRequire = (name) => {
  if (name === "@/auth") return { auth: async () => session };
  if (name === "@/app/lib/firebase-admin") return { adminFirestore: () => db, adminBucket: () => bucket };
  if (name === "next/server") return { NextResponse: { json: (body, options = {}) => ({ body, status: options.status ?? 200 }) } };
  if (name === "firebase-admin/firestore") return { FieldValue: { serverTimestamp: () => "timestamp" } };
  return require(name);
};
new Function("require", "module", "exports", code)(mockRequire, moduleUnderTest, moduleUnderTest.exports);

async function request(action, values = {}, options = {}) {
  const headers = { host: "example.test", origin: "https://example.test", "content-type": "application/json", ...options.headers };
  const body = JSON.stringify({ action, ...values });
  return moduleUnderTest.exports.POST(new Request("https://example.test/api/data", { method: "POST", headers, body }));
}

test.beforeEach(() => {
  records.clear();
  objects.clear();
  nextId = 0;
  session = { user: { id: "alice", email: "alice@example.test", name: "Alice" } };
  process.env.COMMENT_SIGNING_SECRET = "test-only-signing-secret-not-for-production";
});

test("requires a same-origin authenticated session", async () => {
  assert.equal((await request("profile", {}, { headers: { origin: "https://attacker.test" } })).status, 403);
  session = null;
  assert.equal((await request("profile")).status, 401);
  assert.equal(records.size, 0);
});

test("profile is bound to the session subject, not a supplied ID or email", async () => {
  records.set("users/bob", { name: "Bob", email: "alice@example.test", bookmarked: [] });
  const response = await request("profile", { userId: "bob" });
  assert.equal(response.status, 200);
  assert.equal(response.body.profile.id, "alice");
  assert.equal(response.body.profile.name, "Alice");
  assert.equal(records.get("users/bob").name, "Bob");
  assert.equal(records.get("users/alice").id, "alice");
});

test("refreshing a deleted profile does not recreate it", async () => {
  assert.equal((await request("profile-read")).status, 404);
  assert.equal(records.has("users/alice"), false);
});

test("legacy and forged comment authorship cannot authorize edits", async () => {
  records.set("tutorials/lower-trick", { likes: 0 });
  records.set("tutorials/lower-trick/comments/legacy", { comment: "old", authorId: "alice", authorSignature: "0".repeat(64) });
  const listing = await request("tutorial", { video: "lower/trick" });
  assert.equal(listing.body.comments[0].canEdit, false);
  const result = await request("comment-edit", { video: "lower/trick", commentId: "legacy", comment: "changed" });
  assert.equal(result.status, 403);
  assert.equal(records.get("tutorials/lower-trick/comments/legacy").comment, "old");
});

test("only the verified author can change a newly created comment", async () => {
  records.set("tutorials/lower-trick", { likes: 0 });
  records.set("users/alice", { name: "Alice" });
  const added = await request("comment-add", { video: "lower/trick", comment: "hello" });
  assert.equal(added.status, 200);
  const commentId = added.body.comment.id;
  session = { user: { id: "bob" } };
  assert.equal((await request("comment-delete", { video: "lower/trick", commentId })).status, 403);
  session = { user: { id: "alice" } };
  assert.equal((await request("comment-edit", { video: "lower/trick", commentId, comment: "updated" })).status, 200);
  assert.equal(records.get(`tutorials/lower-trick/comments/${commentId}`).comment, "updated");
});

test("rejects path traversal and updates only the authenticated user's likes", async () => {
  records.set("users/alice", { liked: [], bookmarked: [], completed: [] });
  records.set("users/bob", { liked: [] });
  records.set("tutorials/lower-trick", { likes: 0 });
  assert.equal((await request("toggle", { video: "lower/../bob", field: "liked" })).status, 400);
  const response = await request("toggle", { video: "lower/trick", field: "liked", userId: "bob" });
  assert.equal(response.status, 200);
  assert.deepEqual(records.get("users/alice").liked, ["lower/trick"]);
  assert.deepEqual(records.get("users/bob").liked, []);
  assert.equal(records.get("tutorials/lower-trick").likes, 1);
});

test("media access requires a session and constrains asset paths", async () => {
  session = null;
  assert.equal((await request("storage-media", { video: "lower/trick", kind: "video" })).status, 401);
  session = { user: { id: "alice" } };
  assert.equal((await request("storage-media", { video: "lower/../../users/bob", kind: "video" })).status, 400);
  const result = await request("storage-media", { video: "lower/trick", kind: "video" });
  assert.equal(result.body.url, "https://signed.example.test/tutorials/lower/trick.mp4");
});

test("avatar uploads and deletes are restricted to the session user's path", async () => {
  records.set("users/alice", { name: "Alice" });
  records.set("users/bob", { photoname: "private-avatar-v1" });
  objects.set("profilepictures/by-user/bob/avatar", { bytes: Buffer.from("bob") });
  const form = new FormData();
  form.set("action", "storage-upload");
  form.set("userId", "bob");
  form.set("file", new Blob([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])], { type: "image/png" }), "avatar.png");
  const upload = await moduleUnderTest.exports.POST(new Request("https://example.test/api/data", {
    method: "POST",
    headers: { host: "example.test", origin: "https://example.test" },
    body: form,
  }));
  assert.equal(upload.status, 200);
  assert.ok(objects.has("profilepictures/by-user/alice/avatar"));
  const removed = await request("storage-remove-avatar", { userId: "bob" });
  assert.equal(removed.status, 200);
  assert.equal(objects.has("profilepictures/by-user/alice/avatar"), false);
  assert.equal(objects.has("profilepictures/by-user/bob/avatar"), true);
});

test("legacy avatars are unlinked, not deleted using untrusted filenames", async () => {
  records.set("users/alice", { photoname: "other-user.png", photourl: "legacy" });
  objects.set("profilepictures/other-user.png", { bytes: Buffer.from("legacy") });
  assert.equal((await request("storage-remove-avatar")).status, 200);
  assert.equal(records.get("users/alice").photourl, "");
  assert.ok(objects.has("profilepictures/other-user.png"));
});

test("image upload rejects invalid files", async () => {
  records.set("users/alice", { name: "Alice" });
  const form = new FormData();
  form.set("action", "storage-upload");
  form.set("file", new Blob(["not an image"], { type: "image/png" }), "fake.png");
  const result = await moduleUnderTest.exports.POST(new Request("https://example.test/api/data", {
    method: "POST",
    headers: { host: "example.test", origin: "https://example.test" },
    body: form,
  }));
  assert.equal(result.status, 400);
  assert.equal(objects.size, 0);
});

test("avatar upload rejects files larger than 2 MiB", async () => {
  records.set("users/alice", { name: "Alice" });
  const image = Buffer.alloc(2 * 1024 * 1024 + 1);
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(image);
  const form = new FormData();
  form.set("action", "storage-upload");
  form.set("file", new Blob([image], { type: "image/png" }), "large.png");
  const result = await moduleUnderTest.exports.POST(new Request("https://example.test/api/data", {
    method: "POST",
    headers: { host: "example.test", origin: "https://example.test" },
    body: form,
  }));
  assert.equal(result.status, 400);
  assert.equal(objects.size, 0);
});
