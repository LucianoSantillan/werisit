export interface SearchableItem {
  id: string;
  name: string;
  tags: string[];
}

/**
 * Serialise items down to the exact shape `buildSearchPrompt` interpolates
 * into the OpenAI prompt: `{ id, name, tags }` per item. This is the single
 * source of truth for both the prompt body and the byte-cap check in
 * `searchItemsAI` — duplicating the projection at either call site is a
 * divergence liability (the cap and the actual prompt could measure
 * different strings).
 */
export function projectItemsForSearch(items: SearchableItem[]): string {
  return JSON.stringify(items.map(({ id, name, tags }) => ({ id, name, tags })));
}
