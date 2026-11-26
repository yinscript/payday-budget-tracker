import { Link, useRouterState } from "@tanstack/react-router";
import { BellRing, ReceiptText, Settings2 } from "lucide-react";

const NAV = [
  { to: "/", label: "Bills", Icon: ReceiptText },
  { to: "/reminders", label: "Reminders", Icon: BellRing },
  { to: "/settings", label: "Settings", Icon: Settings2 },
];

export function AppShell({ children }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isActive = (to) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-background">
      <main className="relative mx-auto w-full max-w-[560px] px-5 pb-36 pt-7 md:max-w-[640px] md:pt-10">{children}</main>

      <nav className="fixed bottom-0 left-1/2 z-40 w-full max-w-[560px] -translate-x-1/2 border-t border-border/70 bg-background/90 backdrop-blur-xl md:max-w-[640px]">
        <div className="mx-auto flex items-stretch justify-around gap-1 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
          {NAV.map(({ to, label, Icon }) => {
            const active = isActive(to);
            return (
              <Link
                key={to}
                to={to}
                className={`flex flex-1 flex-col items-center gap-1 rounded-2xl px-2 py-1.5 text-[11px] font-medium transition-colors ${
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.2 : 1.7} />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}