"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { dashboardNavItems } from "@/lib/dashboardNav";

export default function DashboardSidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 shrink-0">
      {dashboardNavItems.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
              active
                ? "bg-indigo-50 text-indigo-700 font-medium"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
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
        );
      })}
    </nav>
  );
}
