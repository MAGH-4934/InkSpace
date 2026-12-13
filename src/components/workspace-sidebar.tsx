"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import {
  Menu, X, Home, UserRound, PenLine, BookOpen,
  LayoutDashboard, ShieldCheck, Globe, Tag,
  LogIn, UserPlus, LogOut, Info
} from "lucide-react";
import { signOut } from "@/app/actions";

type Props = {
  role: string;
  displayName: string;
  isLoggedIn: boolean;
};

export function WorkspaceSidebar({ role, displayName, isLoggedIn }: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const isEditor = role === "editor" || role === "admin";
  const isAdmin = role === "admin";

  const links = [
    ...(isLoggedIn ? [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/profile", label: "My Profile", icon: UserRound },
      { href: "/write", label: "Write an Article", icon: PenLine },
    ] : []),
    { href: "/blog", label: "Stories", icon: BookOpen },
    { href: "/categories", label: "Categories", icon: Tag },
    { href: "/tags", label: "Tags", icon: Globe },
    { href: "/about", label: "About InkSpace", icon: Info },
    ...(isEditor ? [
      { href: "/admin", label: "Editorial Workspace", icon: ShieldCheck }
    ] : []),
  ];

  const roleLabel = isAdmin ? "ADMIN" : isEditor ? "EDITOR" : "CONTRIBUTOR";

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close navigation backdrop"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 md:hidden"
        />
      )}

      <button
        type="button"
        aria-label="Open navigation menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="fixed left-4 top-5 z-40 flex size-10 items-center justify-center rounded-lg border border-rule bg-paper-raised text-ink shadow-sm transition-colors hover:bg-paper md:hidden"
      >
        <Menu size={22} />
      </button>

      <aside
        className={[
          "group fixed left-0 top-0 z-[60] flex h-dvh flex-col",
          "border-r border-rule bg-paper-raised shadow-lg",
          "transition-[width,transform] duration-300 ease-in-out",
          "w-72 md:w-16 md:hover:w-64 md:focus-within:w-64",
          open ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        ].join(" ")}
      >
        <div className="flex h-20 shrink-0 items-center justify-between border-b border-rule px-4">
          <Link href="/" onClick={() => setOpen(false)}
            className="overflow-hidden whitespace-nowrap font-display text-2xl font-semibold">
            Ink<span className="italic text-accent">Space</span>
          </Link>

          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-2 hover:bg-paper md:hidden"
          >
            <X size={21} />
          </button>
        </div>

        {isLoggedIn && (
          <div className="shrink-0 border-b border-rule p-4">
            <p className="truncate text-sm font-semibold">{displayName}</p>
            <span className="mt-2 inline-flex rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-bold tracking-widest text-accent">
              {roleLabel}
            </span>
          </div>
        )}

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {links.map(({ href, label, icon: Icon }) => {
            const active = pathname === href ||
              (href !== "/" && pathname.startsWith(href + "/"));

            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                title={label}
                className={[
                  "flex items-center gap-4 rounded-xl px-3 py-3",
                  "whitespace-nowrap text-sm transition-colors",
                  active
                    ? "bg-accent text-accent-ink"
                    : "text-ink-muted hover:bg-paper hover:text-ink"
                ].join(" ")}
              >
                <Icon className="size-5 shrink-0" />
                <span className="md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition-opacity">
                  {label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-rule p-3">
          {isLoggedIn ? (
            <form action={signOut}>
              <button
                type="submit"
                className="flex w-full items-center gap-4 rounded-xl px-3 py-3 text-left text-sm text-ink-muted hover:bg-paper hover:text-ink"
              >
                <LogOut className="size-5 shrink-0" />
                <span className="md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                  Sign out
                </span>
              </button>
            </form>
          ) : (
            <>
              <Link href="/login" onClick={() => setOpen(false)}
                className="flex items-center gap-4 rounded-xl px-3 py-3 text-sm text-ink-muted hover:bg-paper">
                <LogIn className="size-5 shrink-0" />
                <span className="md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">Sign in</span>
              </Link>
              <Link href="/register" onClick={() => setOpen(false)}
                className="flex items-center gap-4 rounded-xl bg-accent px-3 py-3 text-sm font-semibold text-accent-ink">
                <UserPlus className="size-5 shrink-0" />
                <span className="md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">Create account</span>
              </Link>
            </>
          )}
          <Link href="/" onClick={() => setOpen(false)}
            className="mt-1 flex items-center gap-4 rounded-xl px-3 py-3 text-sm text-ink-muted hover:bg-paper">
            <Home className="size-5 shrink-0" />
            <span className="md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">Back to website</span>
          </Link>
        </div>
      </aside>
    </>
  );
}
