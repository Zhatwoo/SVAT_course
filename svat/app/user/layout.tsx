import type { Metadata } from "next";
import { UserGuard } from "@/components/auth/UserGuard";
import StudentShell from "@/components/student/StudentShell";

export const metadata: Metadata = {
  title: "One Traders | User Dashboard",
};

export default function UserLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <UserGuard>
      <div className="user-page">
        <StudentShell>{children}</StudentShell>
      </div>
    </UserGuard>
  );
}
