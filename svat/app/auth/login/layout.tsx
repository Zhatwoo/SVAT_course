import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Login | One Traders",
};

export default function LoginLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="login-page">{children}</div>;
}
