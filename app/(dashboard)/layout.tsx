import Link from "next/link";
import { auth, signOut } from "@/lib/auth";
import MobileNav from "./_components/MobileNav";

const navItems = [
  { label: "Profile", href: "/profile", icon: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" },
  { label: "Job Search", href: "/job-search", icon: "M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" },
  { label: "Analyzer", href: "/analyzer", icon: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" },
];

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const isGuest = session?.user?.id === "guest-user-resumeiq";

  const handleSignOut = async () => {
    "use server";
    await signOut({ redirectTo: "/login" });
  };

  return (
    <div className="flex flex-col lg:flex-row h-dvh min-h-0 bg-slate-50 overflow-hidden">
      {/* Mobile top bar + drawer */}
      <MobileNav
        userName={session?.user?.name}
        isGuest={isGuest}
        signOutAction={handleSignOut}
      />

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-60 shrink-0 h-full flex-col overflow-hidden bg-white border-r border-slate-200 p-6">
        <div className="mb-8 shrink-0">
          <h2 className="font-bold text-lg text-indigo-600">ResumeIQ</h2>
          <div className="flex items-center gap-1.5 mt-0.5">
            <p className="text-xs text-slate-400">{session?.user?.name}</p>
            {isGuest && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-500 font-medium">
                Guest
              </span>
            )}
          </div>
        </div>
        <nav className="flex flex-col gap-1 shrink-0">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <svg
                className="w-4 h-4 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d={item.icon}
                />
              </svg>
              {item.label}
            </Link>
          ))}
        </nav>
        <form
          className="mt-auto shrink-0 pt-4"
          action={handleSignOut}
        >
          <button
            type="submit"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors w-full"
          >
            <svg
              className="w-4 h-4 shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
            Sign out
          </button>
        </form>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-h-0 min-w-0 overflow-y-auto px-4 py-5 md:px-6 md:py-6 lg:p-8">
        {children}
      </main>
    </div>
  );
}
