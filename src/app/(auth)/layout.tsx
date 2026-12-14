import Link from "next/link";
import { CheckCircle2, ListChecks, LockKeyhole, Share2 } from "lucide-react";

import { Logo } from "@/components/logo";

const points = [
  {
    icon: ListChecks,
    title: "Lists that stay out of the way",
    body: "Group work, errands and ideas without fighting the interface.",
  },
  {
    icon: Share2,
    title: "Share when you need to",
    body: "Invite someone by email and keep everything else private.",
  },
  {
    icon: LockKeyhole,
    title: "Private by default",
    body: "Row-level security means your lists are only ever yours.",
  },
];

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-svh flex-1 flex-col lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-[#10271e] p-10 text-[#edf7f1] lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(circle at 15% 10%, rgba(78, 190, 143, 0.28), transparent 38%), radial-gradient(circle at 85% 85%, rgba(226, 174, 76, 0.2), transparent 42%)",
          }}
        />
        <div className="relative">
          <Logo href="/login" className="text-[#edf7f1]" />
          <div className="mt-20 max-w-md">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#91c9ae]">
              A calmer to-do list
            </p>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.12] tracking-tight xl:text-5xl">
              Make room for what matters. Leave the rest for later.
            </h1>
            <p className="mt-5 max-w-sm text-base leading-7 text-[#b9d3c5]">
              Tally is a small, focused home for the things you need to do — and
              nothing more.
            </p>
          </div>
        </div>

        <ul className="relative mt-16 space-y-5">
          {points.map((point) => (
            <li key={point.title} className="flex gap-3.5">
              <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-[#9fe0c1]">
                <point.icon aria-hidden className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-medium">{point.title}</p>
                <p className="mt-0.5 max-w-xs text-sm leading-6 text-[#a8c5b5]">
                  {point.body}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <p className="relative mt-14 flex items-center gap-2 text-xs text-[#87a99a]">
          <CheckCircle2 aria-hidden className="h-3.5 w-3.5" />
          Built for real people, on phones and desktops.
        </p>
      </aside>

      <main className="flex flex-1 flex-col">
        <header className="flex items-center justify-between px-5 py-5 sm:px-8 lg:hidden">
          <Logo href="/login" />
          <Link
            href="/login"
            className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Sign in
          </Link>
        </header>
        <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8 sm:py-12">
          <div className="w-full max-w-[420px]">{children}</div>
        </div>
        <footer className="px-5 py-5 text-center text-xs text-muted-foreground sm:px-8">
          Tally · A ZuriMind warm-up project
        </footer>
      </main>
    </div>
  );
}
