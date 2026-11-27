export { default } from "next-auth/middleware";

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/fridge/:path*",
    "/create-meal/:path*",
    "/stats/:path*",
    "/planner/:path*",
    "/shopping-list/:path*",
  ],
};
