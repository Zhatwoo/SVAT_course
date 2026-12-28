import { collection, doc, getDoc, getDocs, serverTimestamp, setDoc } from "firebase/firestore";
import { isAdminMember } from "../auth/admin-member";
import { getClientDb } from "../firebase/client";
import type { UserRole } from "../types";

const ROLE_COLLECTION = "role";
const ADMIN_DOC = "admin";
const USERS_COLLECTION = "users";

export async function resolveUserRole(
  uid: string,
  email?: string | null,
): Promise<UserRole> {
  try {
    const db = getClientDb();
    const [adminSnap, userSnap] = await Promise.all([
      getDoc(doc(db, ROLE_COLLECTION, ADMIN_DOC)),
      getDoc(doc(db, USERS_COLLECTION, uid)),
    ]);

    if (
      isAdminMember(adminSnap.data(), uid, email) ||
      userSnap.data()?.role === "admin"
    ) {
      return "admin";
    }
  } catch {
    // Fall back to student if role documents are missing or rules block reads.
  }

  return "student";
}

/** Save each student as their own document in the users collection. */
export async function registerUserRole(
  uid: string,
  email: string,
  displayName?: string,
  accessCodeUsed?: string,
) {
  const normalizedEmail = email.trim().toLowerCase();
  const name = displayName?.trim() || "Student";

  await setDoc(
    doc(getClientDb(), USERS_COLLECTION, uid),
    {
      uid,
      email: normalizedEmail,
      displayName: name,
      role: "student" as const,
      ...(accessCodeUsed ? { accessCodeUsed } : {}),
      createdAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function listAllUsers() {
  const snap = await getDocs(collection(getClientDb(), USERS_COLLECTION));
  return snap.docs.map((docSnap) => ({
    uid: docSnap.id,
    ...docSnap.data(),
  }));
}
