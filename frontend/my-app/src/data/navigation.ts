export interface NavLink {
  href: string;
  label: string;
}

// Only routes that exist today. Add new entries when the page ships.
export const NAV_LINKS: NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/studio", label: "Studio" },
  { href: "/about", label: "About" },
  { href: "/instructions", label: "Instructions" },
];

// Translation Studio route. Live since the Studio phase.
export const STUDIO_PATH = "/studio";
