import "server-only";

import { isAdminMember } from "@/lib/auth/admin-member";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin-config";
import type { UserRole } from "@/lib/types";

const ROLE_COLLECTION = "role";
const ADMIN_DOC = "admin";
const USERS_COLLECTION = "users";

function resolveRoleFromDocs(
  uid: string,
  email: string | null | undefined,
  adminData: Record<string, unknown> | undefined,
  userData: Record<string, unknown> | undefined,
): UserRole {
  return isAdminMember(adminData, uid, email) || userData?.role === "admin"
    ? "admin"
    : "student";
}

function parseFirestoreValue(value: unknown): unknown {
  if (!value || typeof value !== "object") return undefined;

  const typed = value as Record<string, unknown>;
  if ("stringValue" in typed) return typed.stringValue;
  if ("booleanValue" in typed) return typed.booleanValue;
  if ("integerValue" in typed) return Number(typed.integerValue);
  if ("doubleValue" in typed) return typed.doubleValue;
  if ("mapValue" in typed) {
    const mapValue = typed.mapValue as { fields?: Record<string, unknown> };
    return parseFirestoreFields(mapValue.fields);
  }
  if ("arrayValue" in typed) {
    const values = (typed.arrayValue as { values?: unknown[] })?.values ?? [];
    return values.map(parseFirestoreValue);
  }

  return undefined;
}

function parseFirestoreFields(
  fields: Record<string, unknown> | undefined,
): Record<string, unknown> {
  if (!fields) return {};

  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    const parsed = parseFirestoreValue(value);
    if (parsed !== undefined) {
      result[key] = parsed;
    }
  }
  return result;
}

async function fetchFirestoreDoc(
  projectId: string,
  docPath: string,
  idToken: string,
): Promise<Record<string, unknown> | undefined> {
  const response = await fetch(
    `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${docPath}`,
    {
      headers: { Authorization: `Bearer ${idToken}` },
      cache: "no-store",
    },
  );

  if (response.status === 404) return undefined;
  if (!response.ok) return undefined;

  const data = (await response.json()) as { fields?: Record<string, unknown> };
  return parseFirestoreFields(data.fields);
}

async function resolveRoleViaRest(
  uid: string,
  email: string | null | undefined,
  idToken: string,
): Promise<UserRole> {
  const projectId =
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID;
  if (!projectId) {
    return "student";
  }

  const [adminData, userData] = await Promise.all([
    fetchFirestoreDoc(projectId, `${ROLE_COLLECTION}/${ADMIN_DOC}`, idToken),
    fetchFirestoreDoc(projectId, `${USERS_COLLECTION}/${uid}`, idToken),
  ]);

  return resolveRoleFromDocs(uid, email, adminData, userData);
}

async function resolveRoleViaAdminSdk(
  uid: string,
  email?: string | null,
): Promise<UserRole> {
  const { getAdminDb } = await import("@/lib/firebase/admin");
  const db = getAdminDb();
  const [adminSnap, userSnap] = await Promise.all([
    db.collection(ROLE_COLLECTION).doc(ADMIN_DOC).get(),
    db.collection(USERS_COLLECTION).doc(uid).get(),
  ]);

  return resolveRoleFromDocs(uid, email, adminSnap.data(), userSnap.data());
}

export async function resolveServerUserRole(
  uid: string,
  email?: string | null,
  idToken?: string,
): Promise<UserRole> {
  if (isFirebaseAdminConfigured()) {
    try {
      return await resolveRoleViaAdminSdk(uid, email);
    } catch {
      // Fall through to REST when Admin SDK cannot load on the host.
    }
  }

  if (idToken) {
    return resolveRoleViaRest(uid, email, idToken);
  }

  return "student";
}
