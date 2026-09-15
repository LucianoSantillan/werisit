import { projectItemsForSearch } from '../search-projection';
import { buildSearchPrompt } from '../index';

/**
 * `projectItemsForSearch` is the single source of truth for the JSON
 * projection that buildSearchPrompt feeds to OpenAI. The byte-cap check (the
 * searchItemsAI cap) measures the same string, so divergence between this
 * helper and the prompt is a correctness bug — not a refactor smell.
 *
 * This test pins both halves: the helper returns the expected JSON, and
 * buildSearchPrompt consumes it verbatim. One test, two assertions.
 */
describe('projectItemsForSearch', () => {
  it('returns the JSON projection that buildSearchPrompt uses verbatim', () => {
    const items = [
      { id: 'a', name: 'apple', tags: ['fruit', 'red'] },
      { id: 'b', name: 'pear', tags: ['fruit'] },
    ];

    const projected = projectItemsForSearch(items);

    // The helper must serialise exactly { id, name, tags } per item — no
    // extra fields, no missing fields, no key reordering surprises.
    expect(projected).toBe(JSON.stringify([
      { id: 'a', name: 'apple', tags: ['fruit', 'red'] },
      { id: 'b', name: 'pear', tags: ['fruit'] },
    ]));

    // buildSearchPrompt must consume the helper output verbatim — if it
    // re-projects from SearchableItem[] instead of accepting the projected
    // string, the projection can silently diverge.
    const prompt = buildSearchPrompt('find me fruit', projected);
    expect(prompt).toContain(projected);
  });
});
