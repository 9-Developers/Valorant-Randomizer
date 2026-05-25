"use client";

import { ThemeProvider } from "next-themes";
import { type ReactNode } from "react";

export function Provider({
  children,
}: Readonly<{ children: ReactNode }>): ReactNode {
  return (
    <ThemeProvider
      attribute="class"
      themes={["latte", "frappe", "macchiato", "mocha", "light", "dark"]}
    >
      {children}
    </ThemeProvider>
  );
}
