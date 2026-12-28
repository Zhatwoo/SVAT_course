import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign Up | One Traders",
};

export default function SignupLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="login-page">{children}</div>;
}
