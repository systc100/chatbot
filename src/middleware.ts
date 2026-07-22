export { default } from "next-auth/middleware";

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/skus/:path*",
    "/inbound/:path*",
    "/inventory/:path*",
    "/outbound/:path*",
    "/finance/:path*",
    "/account/:path*",
    "/admin/:path*",
    "/pending",
  ],
};
