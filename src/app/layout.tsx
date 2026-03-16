import "~/styles/globals.css";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { type Metadata } from "next";
import { ThemeProvider } from "next-themes";
import { type ReactNode } from "react";

import { Header } from "~/app/_components";

export const metadata: Metadata = {
  title: "Valorant randomizer",
  description: "Randomized agents and weapons for Valorant",
  icons: [{ rel: "icon", url: "/favicon.ico" }],
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>): ReactNode {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider
          attribute="class"
          themes={["dark", "frappe", "latte", "light", "macchiato", "mocha"]}
          value={{
            dark: "mocha",
            frappe: "frappe",
            latte: "latte",
            light: "latte",
            macchiato: "macchiato",
            mocha: "mocha",
          }}
        >
          <Header />
          <main>{children}</main>
        </ThemeProvider>

        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
