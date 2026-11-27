import { isPlaceholder } from "@/lib/publication";

/** Affiche un texte ; si c'est un placeholder, il est rendu de façon visible et explicite. */
export function Txt({ value }: { value: string }) {
  if (isPlaceholder(value)) return <span className="ph">{value}</span>;
  return <>{value}</>;
}
