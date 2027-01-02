import type { NextConfig } from "next";

if (process.env.VERCEL === "1" && process.env.VERCEL_ENV === "production") {
  const missingSupabaseVariables = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  ].filter((name) => !process.env[name]?.trim());

  if (missingSupabaseVariables.length > 0) {
    throw new Error(
      `Vercel Production build is missing required Supabase environment variables: ${missingSupabaseVariables.join(", ")}`,
    );
  }
}

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
