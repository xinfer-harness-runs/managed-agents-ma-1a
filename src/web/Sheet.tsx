import type { ReactNode } from "react";

/** One paper-white sheet below the nav bar (R76). */
export function Sheet({ children }: { children: ReactNode }) {
  return (
    <main className="page-sheet">
      <div className="sheet">{children}</div>
    </main>
  );
}

/** The links under a form, in one row: the first at the sheet's left edge, the last at its right edge (R76). */
export function FormLinks({ links }: { links: [href: string, text: string][] }) {
  return (
    <div className="form-links">
      {links.map(([href, text]) => (
        <a key={href} href={href}>
          {text}
        </a>
      ))}
    </div>
  );
}
