import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function getSafeNextDestination(value: string | null, origin: string) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return new URL("/dashboard", origin);
  }

  try {
    const destination = new URL(value, origin);
    const requestOrigin = new URL(origin);

    if (
      destination.origin !== requestOrigin.origin ||
      destination.username ||
      destination.password
    ) {
      return new URL("/dashboard", origin);
    }

    return destination;
  } catch {
    return new URL("/dashboard", origin);
  }
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const safeNext = getSafeNextDestination(requestUrl.searchParams.get("next"), requestUrl.origin);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(safeNext);
    }
  }

  return NextResponse.redirect(
    new URL("/login?error=Email%20verification%20failed", requestUrl.origin)
  );
}
