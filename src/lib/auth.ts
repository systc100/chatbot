import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) return null;
        const user = await prisma.user.findUnique({
          where: { email: credentials.email.toLowerCase().trim() },
          include: { customer: true },
        });
        if (!user || user.status === "disabled") return null;
        const ok = await bcrypt.compare(credentials.password, user.passwordHash);
        if (!ok) return null;
        if (user.role === "customer") {
          if (!user.customer || user.customer.status === "disabled") return null;
        }
        return {
          id: user.id,
          email: user.email,
          role: user.role,
          customerId: user.customerId,
          customerStatus: user.customer?.status ?? null,
          customerCode: user.customer?.code ?? null,
          customerName: user.customer?.name ?? null,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const u = user as {
          id: string;
          role: string;
          customerId?: string | null;
          customerStatus?: string | null;
          customerCode?: string | null;
          customerName?: string | null;
        };
        token.id = u.id;
        token.role = u.role;
        token.customerId = u.customerId ?? null;
        token.customerStatus = u.customerStatus ?? null;
        token.customerCode = u.customerCode ?? null;
        token.customerName = u.customerName ?? null;
      }

      // 每次校验会话时从数据库刷新客户状态/编码，
      // 避免管理员审核后仍提示「未登录或未开通」
      if (token.customerId) {
        const customer = await prisma.customer.findUnique({
          where: { id: token.customerId as string },
          select: { status: true, code: true, name: true },
        });
        if (customer) {
          token.customerStatus = customer.status;
          token.customerCode = customer.code;
          token.customerName = customer.name;
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.customerId = (token.customerId as string | null) ?? null;
        session.user.customerStatus =
          (token.customerStatus as string | null) ?? null;
        session.user.customerCode =
          (token.customerCode as string | null) ?? null;
        session.user.customerName =
          (token.customerName as string | null) ?? null;
      }
      return session;
    },
  },
};
