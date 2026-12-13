import "server-only";

import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

function adminApp() {
  const existing = getApps().find((app) => app.name === "freestyle-server");
  if (existing) return existing;

  const credentials = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const projectId = process.env.NEXT_PUBLIC_PROJECT_ID;
  if (!projectId) throw new Error("Firebase project ID is not configured");

  let credential = applicationDefault();
  if (credentials) {
    const serviceAccount: unknown = JSON.parse(credentials);
    if (!serviceAccount || typeof serviceAccount !== "object") {
      throw new Error("Firebase service account is invalid");
    }
    const fields = serviceAccount as Record<string, unknown>;
    if (fields.project_id !== projectId ||
        typeof fields.client_email !== "string" ||
        typeof fields.private_key !== "string") {
      throw new Error("Firebase service account project does not match the application");
    }
    credential = cert({
      projectId,
      clientEmail: fields.client_email,
      privateKey: fields.private_key,
    });
  }
  return initializeApp({ credential, projectId }, "freestyle-server");
}

export function adminFirestore() {
  return getFirestore(adminApp());
}

export function adminBucket() {
  const bucket = process.env.NEXT_PUBLIC_STORAGE_BUCKET;
  if (!bucket) throw new Error("Firebase Storage bucket is not configured");
  return getStorage(adminApp()).bucket(bucket);
}
