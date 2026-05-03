/**
 * Providers slot.
 *
 * FlightShield is a dark-only product. We previously wired next-themes
 * here for a light/dark toggle; that was removed so the surface stays
 * consistent across screens and screenshots.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
