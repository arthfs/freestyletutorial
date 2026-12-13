import { createHmac, timingSafeEqual } from "crypto";
import { FieldValue, type DocumentData } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { adminBucket, adminFirestore } from "@/app/lib/firebase-admin";
import type { Profile, TutorialComment } from "@/app/lib/data-types";

export const runtime = "nodejs";
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const PRIVATE_AVATAR = "private-avatar-v1";

class RequestError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function text(value: unknown, limit: number): string {
  if (typeof value !== "string" || value.length > limit) {
    throw new RequestError(400, "Invalid request");
  }
  return value;
}

function segment(value: unknown): string {
  const result = text(value, 160);
  if (!result || result === "." || result === ".." || result.includes("/") || /[\u0000-\u001f]/.test(result)) {
    throw new RequestError(400, "Invalid identifier");
  }
  return result;
}

function videoPath(value: unknown): { video: string; tutorialId: string } {
  const video = text(value, 320);
  const parts = video.split("/");
  if (parts.length !== 2 || !["lower", "upper", "sit"].includes(parts[0])) {
    throw new RequestError(400, "Invalid tutorial");
  }
  return { video: `${parts[0]}/${segment(parts[1])}`, tutorialId: `${parts[0]}-${parts[1]}` };
}

function profile(id: string, data: DocumentData): Profile {
  const stringValue = (value: unknown) => typeof value === "string" ? value : "";
  const list = (value: unknown) => Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
  return {
    id,
    name: stringValue(data.name),
    photo: stringValue(data.photo),
    photourl: stringValue(data.photourl),
    photoname: stringValue(data.photoname),
    bookmarked: list(data.bookmarked),
    completed: list(data.completed),
    liked: list(data.liked),
  };
}

function commentSignature(tutorialId: string, commentId: string, authorId: string): string {
  const secret = process.env.COMMENT_SIGNING_SECRET;
  if (!secret || secret.length < 32) throw new Error("COMMENT_SIGNING_SECRET must contain at least 32 characters");
  return createHmac("sha256", secret).update(JSON.stringify([tutorialId, commentId, authorId])).digest("hex");
}

function isCommentOwner(data: DocumentData, tutorialId: string, commentId: string, userId: string): boolean {
  if (data.authorId !== userId || typeof data.authorSignature !== "string" ||
      !/^[0-9a-f]{64}$/.test(data.authorSignature)) return false;
  const expected = Buffer.from(commentSignature(tutorialId, commentId, userId), "hex");
  return timingSafeEqual(Buffer.from(data.authorSignature, "hex"), expected);
}

function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function readBytes(req: Request, maximum: number): Promise<Uint8Array> {
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maximum) throw new RequestError(413, "Request too large");
  const reader = req.body?.getReader();
  if (!reader) throw new RequestError(400, "Missing request body");
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maximum) throw new RequestError(413, "Request too large");
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}

async function readBody(req: Request): Promise<Record<string, unknown>> {
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    throw new RequestError(415, "Expected JSON");
  }
  const bytes = await readBytes(req, 32_768);
  let body: unknown;
  try {
    body = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new RequestError(400, "Invalid JSON");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new RequestError(400, "Invalid request");
  }
  return body as Record<string, unknown>;
}

function imageContentType(bytes: Uint8Array): string {
  if (bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((value, i) => bytes[i] === value)) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
  if (bytes.length >= 12 && Buffer.from(bytes.slice(0, 4)).toString("ascii") === "RIFF" &&
      Buffer.from(bytes.slice(8, 12)).toString("ascii") === "WEBP") return "image/webp";
  if (bytes.length >= 6 && ["GIF87a", "GIF89a"].includes(Buffer.from(bytes.slice(0, 6)).toString("ascii"))) return "image/gif";
  throw new RequestError(400, "Unsupported image format");
}

async function signedRead(path: string): Promise<string> {
  const [url] = await adminBucket().file(path).getSignedUrl({
    version: "v4",
    action: "read",
    expires: Date.now() + 15 * 60 * 1000,
  });
  return url;
}

export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) throw new RequestError(403, "Invalid origin");
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId || !/^[A-Za-z0-9_-]{1,128}$/.test(userId)) {
      throw new RequestError(401, "Authentication required");
    }
    const db = adminFirestore();
    const userRef = db.collection("users").doc(userId);

    const contentType = req.headers.get("content-type") ?? "";
    if (contentType.toLowerCase().startsWith("multipart/form-data;")) {
      const bytes = await readBytes(req, MAX_IMAGE_BYTES + 16_384);
      let form: FormData;
      try {
        form = await new Request(req.url, { method: "POST", headers: { "content-type": contentType }, body: Buffer.from(bytes) }).formData();
      } catch {
        throw new RequestError(400, "Invalid upload");
      }
      if (form.get("action") !== "storage-upload" || form.getAll("file").length !== 1) {
        throw new RequestError(400, "Invalid upload");
      }
      const file = form.get("file");
      if (!file || typeof file === "string" || file.size === 0 || file.size > MAX_IMAGE_BYTES) {
        throw new RequestError(400, "Image must be at most 2 MB");
      }
      const image = new Uint8Array(await file.arrayBuffer());
      const mime = imageContentType(image);
      if (!(await userRef.get()).exists) throw new RequestError(404, "Profile not found");
      await adminBucket().file(`profilepictures/by-user/${userId}/avatar`).save(Buffer.from(image), {
        contentType: mime,
        metadata: { cacheControl: "private, max-age=0, no-store" },
      });
      await userRef.update({ photoname: PRIVATE_AVATAR, photourl: "" });
      const updated = await userRef.get();
      return NextResponse.json({ profile: profile(userId, updated.data() ?? {}) });
    }

    const body = await readBody(req);
    switch (body.action) {
      case "profile": {
        const result = await db.runTransaction(async (tx) => {
          const snapshot = await tx.get(userRef);
          if (snapshot.exists) return profile(userId, snapshot.data() ?? {});
          const initial = {
            id: userId,
            email: session.user?.email ?? "",
            name: session.user?.name ?? "",
            photo: session.user?.image ?? "",
            bookmarked: [],
            completed: [],
            liked: [],
          };
          tx.create(userRef, initial);
          return profile(userId, initial);
        });
        return NextResponse.json({ profile: result });
      }
      case "profile-read": {
        const snapshot = await userRef.get();
        if (!snapshot.exists) throw new RequestError(404, "Profile not found");
        return NextResponse.json({ profile: profile(userId, snapshot.data() ?? {}) });
      }
      case "profile-update": {
        const changes: Record<string, string> = {};
        if (body.name !== undefined) changes.name = text(body.name, 100).trim();
        if (!Object.keys(changes).length) throw new RequestError(400, "No changes supplied");
        await userRef.update(changes);
        const snapshot = await userRef.get();
        return NextResponse.json({ profile: profile(userId, snapshot.data() ?? {}) });
      }
      case "profile-delete":
        await userRef.delete();
        return NextResponse.json({ ok: true });
      case "storage-list": {
        const category = text(body.category, 10);
        if (!["lower", "upper", "sit"].includes(category)) throw new RequestError(400, "Invalid category");
        const prefix = `tutorials/${category}/`;
        const [files] = await adminBucket().getFiles({ prefix });
        const names = files.map((file) => file.name.slice(prefix.length))
          .filter((name) => !name.includes("/") && name.endsWith(".mp4"))
          .map((name) => name.slice(0, -4));
        const tricks = await Promise.all(names.map(async (name) => ({
          name,
          url: await signedRead(`${prefix}${name}.png`),
        })));
        return NextResponse.json({ tricks });
      }
      case "storage-media": {
        const { video } = videoPath(body.video);
        if (body.kind !== "video" && body.kind !== "thumbnail") throw new RequestError(400, "Invalid media type");
        const extension = body.kind === "video" ? "mp4" : "png";
        return NextResponse.json({ url: await signedRead(`tutorials/${video}.${extension}`) });
      }
      case "storage-avatar": {
        const snapshot = await userRef.get();
        if (!snapshot.exists) throw new RequestError(404, "Profile not found");
        if (snapshot.data()?.photoname !== PRIVATE_AVATAR) return NextResponse.json({ url: "" });
        return NextResponse.json({ url: await signedRead(`profilepictures/by-user/${userId}/avatar`) });
      }
      case "storage-remove-avatar": {
        const snapshot = await userRef.get();
        if (!snapshot.exists) throw new RequestError(404, "Profile not found");
        if (snapshot.data()?.photoname === PRIVATE_AVATAR) {
          const file = adminBucket().file(`profilepictures/by-user/${userId}/avatar`);
          const [exists] = await file.exists();
          if (exists) await file.delete();
        }
        await userRef.update({ photoname: "", photourl: "" });
        const updated = await userRef.get();
        return NextResponse.json({ profile: profile(userId, updated.data() ?? {}) });
      }
      case "tutorials": {
        const docs = await db.collection("tutorials").get();
        return NextResponse.json({ ids: docs.docs.map((doc) => doc.id) });
      }
      case "tutorial": {
        const { tutorialId } = videoPath(body.video);
        const ref = db.collection("tutorials").doc(tutorialId);
        const [snapshot, comments] = await Promise.all([ref.get(), ref.collection("comments").get()]);
        if (!snapshot.exists) throw new RequestError(404, "Tutorial not found");
        const likes = snapshot.data()?.likes;
        const results: TutorialComment[] = comments.docs.flatMap((doc) => {
          const data = doc.data();
          if (typeof data.comment !== "string") return [];
          return [{
            id: doc.id,
            commenter: typeof data.commenter === "string" ? data.commenter : "",
            date: typeof data.date === "string" ? data.date : "",
            comment: data.comment,
            canEdit: isCommentOwner(data, tutorialId, doc.id, userId),
          }];
        });
        return NextResponse.json({ likes: typeof likes === "number" && Number.isFinite(likes) ? likes : 0, comments: results });
      }
      case "toggle": {
        const { video, tutorialId } = videoPath(body.video);
        if (body.field !== "liked" && body.field !== "bookmarked" && body.field !== "completed") {
          throw new RequestError(400, "Invalid field");
        }
        const field = body.field;
        const tutorialRef = db.collection("tutorials").doc(tutorialId);
        const result = await db.runTransaction(async (tx) => {
          const [user, tutorial] = await Promise.all([tx.get(userRef), tx.get(tutorialRef)]);
          if (!user.exists || !tutorial.exists) throw new RequestError(404, "Record not found");
          const current = profile(userId, user.data() ?? {});
          const active = current[field].includes(video);
          const values = active ? current[field].filter((item) => item !== video) : [...current[field], video];
          tx.update(userRef, { [field]: values });
          let likes = tutorial.data()?.likes;
          likes = typeof likes === "number" && Number.isFinite(likes) ? likes : 0;
          if (field === "liked") {
            likes = Math.max(0, likes + (active ? -1 : 1));
            tx.update(tutorialRef, { likes });
          }
          return { profile: { ...current, [field]: values }, likes };
        });
        return NextResponse.json(result);
      }
      case "comment-add": {
        const { tutorialId } = videoPath(body.video);
        const content = text(body.comment, 2000).trim();
        if (!content) throw new RequestError(400, "Comment cannot be empty");
        const tutorialRef = db.collection("tutorials").doc(tutorialId);
        const commentRef = tutorialRef.collection("comments").doc();
        const signature = commentSignature(tutorialId, commentRef.id, userId);
        const result = await db.runTransaction(async (tx) => {
          const [tutorial, user] = await Promise.all([tx.get(tutorialRef), tx.get(userRef)]);
          if (!tutorial.exists || !user.exists) throw new RequestError(404, "Record not found");
          const commenter = profile(userId, user.data() ?? {}).name;
          const date = new Date().toLocaleString("en-US");
          tx.create(commentRef, {
            commenter, date, comment: content, authorId: userId, authorSignature: signature,
          });
          return { id: commentRef.id, commenter, date, comment: content, canEdit: true };
        });
        return NextResponse.json({ comment: result });
      }
      case "comment-edit":
      case "comment-delete": {
        const { tutorialId } = videoPath(body.video);
        const commentId = segment(body.commentId);
        const commentRef = db.collection("tutorials").doc(tutorialId).collection("comments").doc(commentId);
        const content = body.action === "comment-edit" ? text(body.comment, 2000).trim() : "";
        if (body.action === "comment-edit" && !content) throw new RequestError(400, "Comment cannot be empty");
        await db.runTransaction(async (tx) => {
          const snapshot = await tx.get(commentRef);
          if (!snapshot.exists) throw new RequestError(404, "Comment not found");
          if (!isCommentOwner(snapshot.data() ?? {}, tutorialId, commentId, userId)) {
            throw new RequestError(403, "Comment is read-only");
          }
          if (body.action === "comment-delete") tx.delete(commentRef);
          else tx.update(commentRef, { comment: content });
        });
        return NextResponse.json({ ok: true });
      }
      case "request": {
        const trick = text(body.trick, 200).trim();
        if (!trick) throw new RequestError(400, "Trick cannot be empty");
        const user = await userRef.get();
        if (!user.exists) throw new RequestError(404, "Profile not found");
        await db.collection("requests").add({
          name: profile(userId, user.data() ?? {}).name,
          trick,
          date: new Date().toLocaleString("en-US"),
          userId,
          createdAt: FieldValue.serverTimestamp(),
        });
        return NextResponse.json({ ok: true });
      }
      default:
        throw new RequestError(400, "Unknown action");
    }
  } catch (error) {
    if (error instanceof RequestError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("Data request failed:", error);
    return NextResponse.json({ error: "Unable to process request" }, { status: 500 });
  }
}
