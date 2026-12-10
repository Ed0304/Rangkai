export type NavLabelKey = "home" | "studio" | "references" | "about" | "instructions";

export interface NavLink {
  href: string;
  labelKey: NavLabelKey;
}

// Only routes that exist today. Add new entries when the page ships.
// Labels resolve through SITE_STRINGS so nav follows the global language.
export const NAV_LINKS: NavLink[] = [
  { href: "/", labelKey: "home" },
  { href: "/studio", labelKey: "studio" },
  { href: "/references", labelKey: "references" },
  { href: "/about", labelKey: "about" },
  { href: "/instructions", labelKey: "instructions" },
];

// Translation Studio route. Live since the Studio phase.
export const STUDIO_PATH = "/studio";
