import { auth } from "@/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const isLoggedIn = !!req.auth;
  const isOnDashboard = req.nextUrl.pathname.startsWith("/dashboard");
  const role = (req.auth?.user as any)?.role || "employee";

  const employeeAllowedPaths = [
    "/dashboard/chat",
    "/dashboard/requests",
    "/dashboard/profile",
    "/dashboard",
  ];

  if (isOnDashboard) {
    if (!isLoggedIn) {
      return NextResponse.redirect(new URL("/login", req.nextUrl));
    }

    if (role === "employee") {
      const path = req.nextUrl.pathname;
      const isAllowed = employeeAllowedPaths.some(
        (allowed) => path === allowed || path.startsWith(`${allowed}/`),
      );

      if (!isAllowed) {
        return NextResponse.redirect(new URL("/dashboard/chat", req.nextUrl));
      }
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/dashboard/:path*"],
};
