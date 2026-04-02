import Link from "next/link";
import { auth, signOut } from "@/lib/auth";

const navItems = [
  { label: "Profile", href: "/profile" },
  { label: "Analyzer", href: "/analyzer" },
  { label: "Editor", href: "/editor" },
  { label: "Export", href: "/export" },
];

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 border-r border-gray-200 p-6 flex flex-col">
        <h2 className="font-bold text-lg mb-1">ResumeIQ</h2>
        <p className="text-sm text-gray-500 mb-8">{session?.user?.name}</p>
        <nav className="flex flex-col gap-3 flex-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-gray-700 hover:text-black transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/login" });
          }}
        >
          <button
            type="submit"
            className="text-sm text-gray-500 hover:text-black transition-colors"
          >
            Sign out
          </button>
        </form>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
