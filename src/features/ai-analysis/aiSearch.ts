import { OPENAI_API_KEY } from '@env';
import { logAIError } from '../../shared/lib/error-logging';
import { logger } from '../../shared/lib/file-logger';

interface SearchableItem {
  id: string;
  name: string;
  tags: string[];
}

export interface AISearchResult {
  ids: string[];
  totalTokens: number;
  prompt: string;
}

/**
 * Searches items using OpenAI to find semantic matches for the user's query.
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

    const itemsList = JSON.stringify(
      items.map(({ id, name, tags }) => ({ id, name, tags }))
    );

    const requestPayload = {
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: `Sos un buscador semántico de objetos/items. El usuario busca: "${query}"

Acá tenés la lista de items disponibles (cada uno con id, name y tags):
${itemsList}

Devolvé ÚNICAMENTE un JSON array con los IDs de los 5 items que más coincidan con la búsqueda del usuario. Considerá significado semántico, sinónimos, conceptos relacionados, y variaciones del idioma (español argentino).
Si hay menos de 5 items relevantes, devolvé solo los que sean relevantes.

Respondé SOLO con el JSON array, sin explicaciones. Ejemplo: ["id1", "id2", "id3"]`,
        },
      ],
      max_tokens: 200,
    };

    logger.info('[searchItemsWithAI] Sending request to OpenAI API', {
      model: requestPayload.model,
      maxTokens: requestPayload.max_tokens,
    });

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify(requestPayload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('[searchItemsWithAI] OpenAI API request failed', {
        status: response.status,
        errorText: errorText.substring(0, 500),
      });
      logAIError(
        new Error(`OpenAI API request failed with status ${response.status}`),
        'analyze',
        { context: { responseStatus: response.status, responseText: errorText.substring(0, 500) } }
      );
      throw new Error(`OpenAI API request failed with status ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    const totalTokens = data.usage?.total_tokens ?? 0;

    logger.info('[searchItemsWithAI] Response received', {
      totalTokens,
      content: content?.substring(0, 200),
    });

    if (!content) {
      logAIError(new Error('No content in OpenAI response'), 'analyze', {
        context: { response: JSON.stringify(data).substring(0, 500) },
      });
      throw new Error('No response from OpenAI');
    }

    // Parse JSON response - strip markdown code blocks if present
    let jsonString = content.trim();
    if (jsonString.startsWith('```')) {
      jsonString = jsonString.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
    }

    const ids = JSON.parse(jsonString) as string[];

    // Validate that returned IDs exist in the original items
    const validItemIds = new Set(items.map((item) => item.id));
    const validIds = ids.filter((id) => validItemIds.has(id));

    logger.info('[searchItemsWithAI] AI search complete', {
      returnedIds: ids.length,
      validIds: validIds.length,
      totalTokens,
    });

    return { ids: validIds, totalTokens, prompt: requestPayload.messages[0].content };
  } catch (error) {
    logger.error('[searchItemsWithAI] AI search failed', {
      error: error instanceof Error ? error.message : String(error),
      query,
    });

    if (error instanceof Error && !error.message.includes('OpenAI API request failed')) {
      logAIError(error, 'analyze', { context: { query } });
    }

    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to perform AI search. Please try again.');
  }
}
