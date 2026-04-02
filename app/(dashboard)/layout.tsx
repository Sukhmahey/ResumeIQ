import Link from "next/link";

const navItems = [
  { label: "Profile", href: "/profile" },
  { label: "Analyzer", href: "/analyzer" },
  { label: "Editor", href: "/editor" },
  { label: "Export", href: "/export" },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <aside
        style={{
          width: "220px",
          borderRight: "1px solid #eee",
          padding: "24px 16px",
        }}
      >
        <h2 style={{ marginBottom: "24px" }}>ResumeIQ</h2>
        <nav style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {navItems.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main style={{ flex: 1, padding: "32px" }}>{children}</main>
    </div>
  );
}
