import Link from "next/link";
import { type ReactNode } from "react";

import { GitLabIcon, ThemeSwitcher } from "~/app/_components";

export function Settings(): ReactNode {
  return (
    <div className="settings">
      <Link
        href="https://gitlab.com/9developers/valorant-randomizer"
        target="_blank"
      >
        <GitLabIcon />
      </Link>

      <ThemeSwitcher />
    </div>
  );
}
