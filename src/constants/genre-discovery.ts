/** Primary accent aligned with SpinLive filter tabs / CTAs (#8b5cf6 violet). */
export const FILTER_TAB_PRIMARY = "#8b5cf6";

/** Display label → API slug (mobile `DISCOVER_GENRE_FILTERS`). */
export const DISCOVER_GENRE_FILTERS = [
  { label: "House", apiGenre: "house" },
  { label: "Techno", apiGenre: "techno" },
  { label: "Hip Hop", apiGenre: "hip-hop" },
  { label: "R&B", apiGenre: "rnb" },
  { label: "EDM", apiGenre: "edm" },
  { label: "Trance", apiGenre: "trance" },
  { label: "Dubstep", apiGenre: "dubstep" },
  { label: "Drum & Bass", apiGenre: "drum-and-bass" },
  { label: "Afrobeat", apiGenre: "afrobeat" },
] as const;

export type DiscoverGenreSlug =
  (typeof DISCOVER_GENRE_FILTERS)[number]["apiGenre"];

/** Normalizes a genre label or slug for comparison: "Hip Hop" / "hip-hop" → "hiphop", "R&B" / "rnb" → "rnb". */
function genreKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, "n")
    .replace(/and/g, "n")
    .replace(/[^a-z0-9]/g, "");
}

/** Display label → API slug; unknown labels are slugified. */
export function genreLabelToSlug(label: string): string {
  const hit = DISCOVER_GENRE_FILTERS.find(
    (g) => genreKey(g.label) === genreKey(label)
  );
  if (hit) return hit.apiGenre;
  return label
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** API slug → display label ("hip-hop" → "Hip Hop"). */
export function genreSlugToLabel(slug: string): string {
  const hit = DISCOVER_GENRE_FILTERS.find(
    (g) => genreKey(g.apiGenre) === genreKey(slug)
  );
  if (hit) return hit.label;
  return slug
    .trim()
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/** True when a DJ genre (slug or label) is the same genre as a filter label. */
export function genreMatches(djGenre: string, filterLabel: string): boolean {
  return genreKey(djGenre) === genreKey(filterLabel);
}
