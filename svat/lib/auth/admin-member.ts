/** Must match isAdmin() in firestore.rules, or the app shows admin views whose reads are denied. */
export function isAdminMember(
  adminData: Record<string, unknown> | undefined,
  uid: string,
  email?: string | null,
): boolean {
  const members = adminData?.members as Record<string, unknown> | undefined;
  if (!members) return false;
  if (members[uid] === true) return true;
  return Boolean(
    email && (members[email] === true || members[email.toLowerCase()] === true),
  );
}
