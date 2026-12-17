import { NavLink, Outlet } from "react-router";

import { cn } from "../lib/cn.ts";

const links = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
];

export const Layout = () => (
  <div className="flex min-h-dvh flex-col">
    <header className="sticky top-0 z-40 flex h-12 items-stretch border-b border-[#393939] bg-shell">
      <NavLink
        to="/"
        className="flex items-center px-4 text-sm font-semibold tracking-[0.1px] whitespace-nowrap text-[#f4f4f4] no-underline hover:text-[#f4f4f4] hover:no-underline md:pr-8"
      >
        Cafe Project
      </NavLink>
      {links.length > 1 && (
        <nav className="flex min-w-0 items-stretch overflow-x-auto">
          {links.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                cn(
                  "relative flex items-center px-4 text-sm whitespace-nowrap text-shell-foreground no-underline hover:bg-shell-hover hover:text-[#f4f4f4] hover:no-underline",
                  isActive &&
                    "bg-shell-active text-[#f4f4f4] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-shell-accent",
                )
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
    <main className="mx-auto w-full max-w-[1312px] flex-1 px-4 py-8 md:px-8 md:py-12">
      <Outlet />
    </main>
  </div>
);
