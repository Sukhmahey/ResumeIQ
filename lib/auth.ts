import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import Google from "next-auth/providers/google";
import GitHub from "next-auth/providers/github";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";

const GUEST_ID = "guest-user-resumeiq";
const GUEST_EMAIL = "guest@resumeiq.local";

async function ensureGuestUser() {
  let user = await prisma.user.findUnique({ where: { id: GUEST_ID } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        id: GUEST_ID,
        name: "Guest User",
        email: GUEST_EMAIL,
      },
    });
  }

  const profile = await prisma.profile.findUnique({ where: { userId: GUEST_ID } });
  if (!profile) {
    await prisma.profile.create({
      data: {
        userId: GUEST_ID,
        fullName: "Alex Morgan",
        email: "alex.morgan@email.com",
        phone: "604-555-0199",
        city: "Vancouver",
        province: "BC",
        country: "Canada",
        linkedin: "linkedin.com/in/alexmorgan",
        summary:
          "Results-driven professional with 5+ years of experience in operations, logistics, and team leadership. Proven ability to streamline workflows, reduce costs, and exceed performance targets across fast-paced environments.",
        skills: [
          "Project Management",
          "Data Analysis",
          "Team Leadership",
          "Process Improvement",
          "Microsoft Excel",
          "Customer Service",
          "Inventory Management",
          "Communication",
          "Problem Solving",
          "Time Management",
        ],
        workExperience: {
          create: [
            {
              company: "Pacific Distribution Co.",
              role: "Operations Supervisor",
              city: "Vancouver",
              country: "Canada",
              startDate: "2022-03",
              current: true,
              bullets: [
                "Managed a team of 15 warehouse associates, achieving 98% order accuracy across 500+ daily shipments",
                "Implemented new inventory tracking system that reduced stock discrepancies by 35%",
                "Coordinated cross-functional logistics operations, cutting average fulfillment time by 20%",
              ],
            },
            {
              company: "Coastal Retail Group",
              role: "Assistant Store Manager",
              city: "Burnaby",
              country: "Canada",
              startDate: "2019-06",
              endDate: "2022-02",
              current: false,
              bullets: [
                "Supervised daily store operations with annual revenue of $2.4M, consistently exceeding sales targets by 12%",
                "Trained and onboarded 30+ seasonal and full-time employees on POS systems and customer service protocols",
                "Analyzed weekly sales data to optimize product placement, driving a 15% increase in high-margin item sales",
              ],
            },
          ],
        },
        education: {
          create: [
            {
              institution: "British Columbia Institute of Technology",
              degree: "Diploma",
              field: "Business Management",
              startDate: "2017-09",
              endDate: "2019-05",
              graduationYear: "2019",
              city: "Burnaby",
              country: "Canada",
            },
          ],
        },
        certifications: {
          create: [
            { name: "WHMIS 2015", issuer: "WorkSafeBC", year: "2023" },
            { name: "First Aid Level 1", issuer: "Canadian Red Cross", year: "2022" },
          ],
        },
      },
    });
  }

  return user;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  adapter: PrismaAdapter(prisma),
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
    }),
    GitHub({
      clientId: process.env.AUTH_GITHUB_ID!,
      clientSecret: process.env.AUTH_GITHUB_SECRET!,
    }),
    Credentials({
      id: "guest",
      name: "Guest",
      credentials: {},
      async authorize() {
        const user = await ensureGuestUser();
        return { id: user.id, name: user.name, email: user.email };
      },
    }),
  ],
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      if (url.startsWith(baseUrl)) return url;
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      return `${baseUrl}/profile`;
    },
  },
});
