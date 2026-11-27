import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/database.types";
import { requireEnv } from "@/lib/env";

// One client per request: Server Components, Server Actions and Route Handlers. RLS applies (D4).
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, {
                ...options,
                httpOnly: true,
                // WebKit drops Secure cookies on http://localhost, also under `next start` (e2e).
                secure: process.env.VERCEL === "1",
                sameSite: "lax",
              });
            }
          } catch {
            // Server Components cannot write cookies; proxy.ts refreshes the session there.
          }
        },
      },
    },
  );
}
