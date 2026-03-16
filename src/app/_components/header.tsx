"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { Settings } from "~/app/_components";

export function Header(): ReactNode {
  const pathname = usePathname();

  return (
    <header className="no-link-format">
      <h1>Valorant Randomizer</h1>

      <nav>
        <Link
          className={pathname.startsWith("/about") ? "active" : ""}
          href="/about"
        >
          <div>About</div>
        </Link>
        <Link
          className={pathname.startsWith("/agent") ? "active" : ""}
          href="/agent"
        >
          <div>Agent</div>
        </Link>
        <Link
          className={pathname.startsWith("/weapon") ? "active" : ""}
          href="/weapon"
        >
          <div>Weapon</div>
        </Link>
      </nav>

      <Settings />
    </header>
  );
}
