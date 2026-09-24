// Documentation pages and folders carry their sort position in the name —
// `2_editor/4_craft/3_difficulty-curve.md` — so the author reorders the sidebar
// by renaming, which Obsidian also shows in the same order. The number never
// reaches a URL: `/docs/editor/craft/difficulty-curve`.

const PREFIX = /^(\d+)_(.+)$/

/** Splits `3_difficulty-curve` into its name and position; unprefixed names sort last. */
export function splitPrefix(segment: string): { name: string; order: number } {
  const match = PREFIX.exec(segment)
  if (!match) return { name: segment, order: Number.MAX_SAFE_INTEGER }
  return { name: match[2] ?? segment, order: Number(match[1]) }
}

/** `2_editor/4_craft/3_difficulty-curve` -> `editor/craft/difficulty-curve`. */
export function stripPrefixes(slug: string): string {
  return slug
    .split('/')
    .map((segment) => splitPrefix(segment).name)
    .join('/')
}
