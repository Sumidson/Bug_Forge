import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = { title: "Forgot password" };

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ auth_error?: string }>;
}) {
  const params = await searchParams;
  const initialMessage = params.auth_error === "reset_session"
    ? "That reset link is invalid or expired. Request a new password reset link."
    : undefined;

  return <ForgotPasswordForm initialMessage={initialMessage} />;
}
