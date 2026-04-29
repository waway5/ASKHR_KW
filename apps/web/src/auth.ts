import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const fallbackDatabaseUrl =
  "postgresql://askhr:askhr_secret@localhost:5432/askhrdb?schema=public";
const resolvedDatabaseUrl =
  process.env.DATABASE_URL?.startsWith("postgresql://") ||
  process.env.DATABASE_URL?.startsWith("postgres://")
    ? process.env.DATABASE_URL
    : fallbackDatabaseUrl;

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: resolvedDatabaseUrl,
    },
  },
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = credentials.email as string;
        const password = credentials.password as string;

        const employee = await prisma.employee.findUnique({
          where: { email },
        });

        if (!employee) {
          return null;
        }

        const isPasswordValid = await bcrypt.compare(
          password,
          employee.password,
        );

        if (!isPasswordValid) {
          return null;
        }

        return {
          id: employee.id,
          email: employee.email,
          name: employee.name,
          role: employee.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
});
