import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// D22. Route handler, not a Server Action, because it must answer with Clear-Site-Data.
export async function POST(request: NextRequest) {
  // CSRF: a cross-site form post could sign the user out; only our own pages may do it.
  const origin = URL.parse(request.headers.get("origin") ?? "");
  if (!origin || origin.host !== request.headers.get("host"))
    return new NextResponse(null, { status: 403 });

  // Local scope: other family phones signed in to the same account stay signed in.
  await (await createClient()).auth.signOut({ scope: "local" });

  const response = NextResponse.redirect(new URL("/login", request.url), 303);
  response.headers.set("Clear-Site-Data", '"cache", "cookies"');
  return response;
}
