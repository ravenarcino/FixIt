import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";

export default withAuth(
  function middleware(req) {
    const pathname = req.nextUrl.pathname;
    const user = req.nextauth.token;

    // Public routes
    const publicRoutes = [
      "/auth/login",
      "/auth/signup",
    ];

    const isPublicRoute = publicRoutes.some(route =>
      pathname.startsWith(route)
    );

    // Not logged in
    if (!user && !isPublicRoute) {
      return NextResponse.redirect(
        new URL("/auth/login", req.url)
      );
    }

    // Logged in users shouldn't see login/signup
    if (user && isPublicRoute) {
      if (user.systemRole === "IT_ADMIN") {
        return NextResponse.redirect(
          new URL("/admin/dashboard", req.url)
        );
      }

      if (user.systemRole === "IT_STAFF") {
        return NextResponse.redirect(
          new URL("/it_staff/dashboard", req.url)
        );
      }

      return NextResponse.redirect(
        new URL("/employee/dashboard", req.url)
      );
    }

    // Admin protection
    if (
      pathname.startsWith("/admin") &&
      user?.systemRole !== "IT_ADMIN"
    ) {
      let redirectUrl = "/employee/dashboard";
      if (user?.systemRole === "IT_STAFF") {
        redirectUrl = "/it_staff/dashboard";
      }
      return NextResponse.redirect(
        new URL(redirectUrl, req.url)
      );
    }

    // IT Staff protection
    if (
      pathname.startsWith("/it_staff") &&
      user?.systemRole !== "IT_STAFF"
    ) {
      let redirectUrl = "/employee/dashboard";
      if (user?.systemRole === "IT_ADMIN") {
        redirectUrl = "/admin/dashboard";
      }
      return NextResponse.redirect(
        new URL(redirectUrl, req.url)
      );
    }

    // Employee protection
    if (
      pathname.startsWith("/employee") &&
      user?.systemRole !== "USER"
    ) {
      let redirectUrl = "/it_staff/dashboard";
      if (user?.systemRole === "IT_ADMIN") {
        redirectUrl = "/admin/dashboard";
      }
      return NextResponse.redirect(
        new URL(redirectUrl, req.url)
      );
    }

    // Generic /dashboard protection
    if (pathname === "/dashboard" && user) {
      if (user.systemRole === "IT_ADMIN") {
        return NextResponse.redirect(
          new URL("/admin/dashboard", req.url)
        );
      }

      if (user.systemRole === "IT_STAFF") {
        return NextResponse.redirect(
          new URL("/it_staff/dashboard", req.url)
        );
      }

      return NextResponse.redirect(
        new URL("/employee/dashboard", req.url)
      );
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: () => true, // Let our middleware handle all authorization logic
    },
  }
);

export const config = {
  matcher: [
    "/admin/:path*",
    "/employee/:path*",
    "/it_staff/:path*",
    "/auth/login",
    "/auth/signup",
    "/dashboard",
  ],
};