import Image from "next/image";
import Link from "next/link";
import { type ReactNode } from "react";

import { GitLabIcon } from "~/app/_components";

export default function AboutPage(): ReactNode {
  return (
    <>
      <div className="logo">
        <Image
          src="/images/Valorant Randomizer.webp"
          alt="Valorant Randomizer logo"
          style={{ objectFit: "contain" }}
          width={192}
          height={192}
        />

        <h1>Valorant Randomizer</h1>
      </div>

      <h2 className="mb-6">About</h2>

      <p>
        Valorant randomizer allows you to get a random agent, weapon, or entire
        loadout. Use the nav bar to go to either the agent or weapon page, or to
        change the theme. The title at the top of the screen will bring you back
        here to the home page.
      </p>

      <h2 className="mb-6">Contribute</h2>

      <div className="links">
        <Link
          href="https://gitlab.com/9developers/valorant-randomizer"
          target="_blank"
        >
          <GitLabIcon />
          <span>GitLab</span>
        </Link>
      </div>
    </>
  );
}
