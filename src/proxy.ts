import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { sanitizeNextPath } from "@/lib/auth/redirect";

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const pathname = request.nextUrl.pathname;
  const isProtected =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/staff") ||
    pathname.startsWith("/admin");

  const isValidSupabaseConfig =
    Boolean(url && anonKey) &&
    !url?.includes("your-project-ref") &&
    !anonKey?.includes("your-supabase");

  if (!isValidSupabaseConfig) {
    if (isProtected) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", sanitizeNextPath(pathname, "/dashboard"));
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  const supabase = createServerClient(url!, anonKey!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request: { headers: request.headers },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isProtected && !user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", sanitizeNextPath(pathname, "/dashboard"));
    return NextResponse.redirect(loginUrl);
  }

  const isAuthPage = pathname === "/login" || pathname === "/register";
  const hasAuthError = Boolean(request.nextUrl.searchParams.get("error"));

  if (user && (isAuthPage || pathname.startsWith("/staff") || pathname.startsWith("/admin"))) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_suspended")
      .eq("id", user.id)
      .single();

    if (profile?.is_suspended) {
      if (isAuthPage) {
        return response;
      }
      return NextResponse.redirect(new URL("/login?error=suspended", request.url));
    }

    if (isAuthPage && !hasAuthError) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    if (pathname.startsWith("/admin") && profile?.role !== "admin") {
      return NextResponse.redirect(new URL("/dashboard?error=forbidden", request.url));
    }

    if (
      pathname.startsWith("/staff") &&
      profile?.role !== "staff" &&
      profile?.role !== "admin"
    ) {
      return NextResponse.redirect(new URL("/dashboard?error=forbidden", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/staff/:path*",
    "/admin/:path*",
    "/login",
    "/register",
  ],
};
