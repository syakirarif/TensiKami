import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Database } from "@/lib/database.types";
import { requireEnv } from "@/lib/env";

// D4: no browser client exists, so the session cookie never needs to be readable by scripts.
export const sessionCookieOptions = {
  httpOnly: true,
  // WebKit drops Secure cookies on http://localhost, also under `next start` (e2e).
  secure: process.env.VERCEL === "1",
  sameSite: "lax",
} as const;

// One client per request (cached, so layout and page share it): Server Components, Server Actions and
// Route Handlers. RLS applies (D4).
export const createClient = cache(async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    {
      cookieOptions: sessionCookieOptions,
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet)
              cookieStore.set(name, value, options);
          } catch {
            // Server Components cannot write cookies; proxy.ts refreshes the session there.
          }
        },
      },
    },
  );
});
