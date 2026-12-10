import type { Metadata } from "next";
import AuthForm from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Login",
  description: "Log in to your Rangkai account.",
};

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
