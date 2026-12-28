import type { Metadata } from "next";
import { AdminGuestOnly } from "@/components/auth/AdminGuestOnly";

export const metadata: Metadata = {
  title: "Admin Login | One Traders",
};

export default function AdminLoginLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AdminGuestOnly>
      <div className="login-page">{children}</div>
    </AdminGuestOnly>
  );
}
