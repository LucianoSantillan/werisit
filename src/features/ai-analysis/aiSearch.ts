import { httpsCallable } from 'firebase/functions';
import { functions } from '../../shared/lib/firebase';
import { logAIError } from '../../shared/lib/error-logging';
import { logger } from '../../shared/lib/file-logger';
import { getCurrentLanguage, type AppLanguage } from '../../i18n';

interface SearchableItem {
  id: string;
  name: string;
  tags: string[];
}

export interface AISearchResult {
  ids: string[];
  totalTokens: number;
}

const searchItemsAIFn = httpsCallable<
  { query: string; items: SearchableItem[]; language: AppLanguage },
  AISearchResult
>(functions, 'searchItemsAI');

/**
 * Searches items using OpenAI (via a Cloud Function proxy) to find semantic
 * matches for the user's query.
 * Returns the top 5 most relevant item IDs and total tokens used.
 */
export async function searchItemsWithAI(
  query: string,
  items: SearchableItem[]
): Promise<AISearchResult> {
  try {
    logger.info('[searchItemsWithAI] Starting AI search', {
      query,
      itemCount: items.length,
    });

    const { data: result } = await searchItemsAIFn({ query, items, language: getCurrentLanguage() });

    logger.info('[searchItemsWithAI] AI search complete', {
      returnedIds: result.ids.length,
      totalTokens: result.totalTokens,
    });

    return result;
  } catch (error) {
    logger.error('[searchItemsWithAI] AI search failed', {
      error: error instanceof Error ? error.message : String(error),
      query,
    });

    logAIError(error instanceof Error ? error : new Error(String(error)), 'analyze', {
      context: { query },
    });

    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to perform AI search. Please try again.');
  }
}
