import { OPENAI_API_KEY } from '@env';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Sentry from '@sentry/react-native';
import { logAIError, logImageError } from '../../shared/lib/error-logging';
import { logger } from '../../shared/lib/file-logger';

export interface AIImageAnalysisResult {
  name: string;
  tags?: string[];
  quantity?: number;
}

/**
 * Converts a local image URI to base64
 * @param uri - The local file URI
 * @returns Base64 encoded string
 */
async function imageUriToBase64(uri: string): Promise<string> {
  try {
    logger.info('[imageUriToBase64] Starting conversion', { uri });

    // Image is already compressed to 512px by the UI (see compressImage in SpacesItemsListPage)
    // Just convert to base64 here
    const manipResult = await ImageManipulator.manipulateAsync(
      uri,
      [], // No resize needed - already done
      { base64: true, format: ImageManipulator.SaveFormat.JPEG, compress: 0.7 }
    );

    if (!manipResult.base64) {
      logger.error('[imageUriToBase64] No base64 data in result', { manipResult });
      throw new Error('Failed to convert image to base64');
    }

    const sizeKB = Math.round(manipResult.base64.length / 1024);
    logger.info('[imageUriToBase64] Successfully converted to base64', {
      sizeKB,
      width: manipResult.width,
      height: manipResult.height,
      estimatedCost: '$0.0025',
    });

    return manipResult.base64;
  } catch (error) {
    logger.error('[imageUriToBase64] Image conversion failed', { uri, error });
    logImageError(error, 'convert', {
      context: { uri, operation: 'base64 conversion' },
    });
    throw new Error('Failed to process image');
  }
}

/**
 * Analyzes an image using GPT-4o Vision and generates a name and tags
 * @param imageUri - The URI of the image to analyze
 * @param extraInfo - Additional context information about the item (not visible in the image)
 * @returns Promise with generated name and tags
 */
export async function analyzeImageForItem(imageUri: string, extraInfo: string): Promise<AIImageAnalysisResult> {
  try {
    logger.info('[analyzeImageForItem] Starting AI image analysis', {
      imageUri,
      hasExtraInfo: !!extraInfo,
      extraInfoLength: extraInfo?.length || 0,
    });
    logger.debug('[analyzeImageForItem] API Key check', {
      apiKeyPresent: !!OPENAI_API_KEY,
      apiKeyPrefix: OPENAI_API_KEY?.substring(0, 10),
    });

    // Convert image to base64
    logger.info('[analyzeImageForItem] Converting image to base64...');
    const base64Image = await imageUriToBase64(imageUri);
    logger.info('[analyzeImageForItem] Image converted', { base64Length: base64Image.length });

    // Prepare request payload
    const requestPayload = {
      model: 'gpt-4o',
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `Analiza esta imagen y proporciona:\n1. Un nombre corto y descriptivo (máximo 50 caracteres)\n2. Entre 3 y 5 etiquetas (tags) relevantes en español para facilitar búsquedas futuras\n3. La cantidad de objetos visibles en la imagen\n\nInformación adicional del usuario sobre el objeto (grabada por voz, puede contener errores gramaticales):\n${extraInfo}\n\nResponde ÚNICAMENTE en formato JSON: {"name": "...", "tags": ["tag1", "tag2", "tag3"], "quantity": 1}\n\nIMPORTANTE:\n- La respuesta debe ser en español (español argentino)\n- El usuario es argentino, así que usa vocabulario argentino cuando sea apropiado\n- La información adicional proviene de grabación de audio, por lo que puede contener errores gramaticales o de transcripción. CORRÍGELOS automáticamente\n- Las palabras que el usuario menciona en la información adicional son las PRIMERAS que le vienen a la mente sobre el objeto. Prioriza incluirlas en el nombre o etiquetas cuando sean relevantes\n- Si las palabras del usuario describen el objeto directamente, úsalas en el nombre\n- Si las palabras del usuario son características adicionales, úsalas como etiquetas\n- Sin embargo, si la información adicional solo sirve como contexto para ayudar a reconocer el objeto (ej: "está en la cocina", "lo compré ayer"), NO incluyas esas palabras en tags/nombre\n- Las etiquetas deben ser palabras clave simples y útiles para búsquedas\n- Las etiquetas NO deben repetir palabras que ya están en el nombre\n- Las etiquetas deben ampliar las posibilidades de búsqueda con términos relacionados, categorías, colores, materiales, usos, etc.\n- Para la cantidad (quantity): cuenta cuántos objetos del mismo tipo hay en la imagen\n- Si el usuario menciona una cantidad en la información adicional (ej: "tres palillos", "3 baterías", "cinco cables"), usa ese número\n- Si no puedes determinar la cantidad con certeza, usa 1 como valor predeterminado\n- La cantidad debe ser un número entero positivo`
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:image/jpeg;base64,${base64Image}`,
              },
            },
          ],
        },
      ],
      max_tokens: 350,
    };

    logger.info('[analyzeImageForItem] Sending request to OpenAI API', {
      model: requestPayload.model,
      maxTokens: requestPayload.max_tokens,
      endpoint: 'chat/completions',
    });

    // Call OpenAI API using fetch
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify(requestPayload),
    });

    logger.info('[analyzeImageForItem] Response received', {
      status: response.status,
      ok: response.ok,
      statusText: response.statusText,
    });

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('[analyzeImageForItem] OpenAI API request failed', {
        status: response.status,
        statusText: response.statusText,
        errorText: errorText.substring(0, 500),
      });
      logAIError(new Error(`OpenAI API request failed with status ${response.status}`), 'analyze', {
        context: {
          responseStatus: response.status,
          responseText: errorText.substring(0, 500), // Limit error text length
          apiEndpoint: 'chat/completions',
        },
      });
      throw new Error(`OpenAI API request failed with status ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    logger.debug('[analyzeImageForItem] Response data received', {
      hasChoices: !!data.choices,
      choicesLength: data.choices?.length,
      model: data.model,
      usage: data.usage,
    });

    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      logger.error('[analyzeImageForItem] No content in OpenAI response', {
        data: JSON.stringify(data).substring(0, 500),
      });
      logAIError(new Error('No content in OpenAI response'), 'parse', {
        context: {
          response: JSON.stringify(data).substring(0, 500),
          apiEndpoint: 'chat/completions',
        },
      });
      throw new Error('No response from OpenAI');
    }

    logger.info('[analyzeImageForItem] OpenAI response content received', {
      contentLength: content.length,
      contentPreview: content.substring(0, 100),
    });

    // Parse JSON response - strip markdown code blocks if present
    logger.debug('[analyzeImageForItem] Parsing JSON response...');
    let jsonString = content.trim();

    // Remove markdown code blocks (```json ... ``` or ``` ... ```)
    if (jsonString.startsWith('```')) {
      logger.debug('[analyzeImageForItem] Detected markdown code block, stripping...');
      jsonString = jsonString.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
      logger.debug('[analyzeImageForItem] Cleaned JSON string', {
        cleanedLength: jsonString.length,
      });
    }

    const result = JSON.parse(jsonString) as AIImageAnalysisResult;
    logger.info('[analyzeImageForItem] Parsed AI result', {
      name: result.name,
      tagsCount: result.tags?.length || 0,
      quantity: result.quantity,
    });

    // Log quantity information to Sentry for debugging
    Sentry.captureMessage('AI Image Analysis - Quantity Debug', {
      level: 'info',
      contexts: {
        ai_response: {
          raw_quantity: result.quantity,
          quantity_type: typeof result.quantity,
          quantity_present: result.quantity !== undefined,
          quantity_value: result.quantity,
          full_result: JSON.stringify(result),
        },
      },
      tags: {
        feature: 'ai',
        action: 'quantity_tracking',
      },
    });

    const finalResult = {
      name: result.name || 'Unnamed Item',
      tags: result.tags || [],
      quantity: result.quantity && result.quantity > 0 ? result.quantity : 1,
    };

    // Log final quantity after validation
    Sentry.captureMessage('AI Image Analysis - Final Quantity', {
      level: 'info',
      contexts: {
        final_result: {
          final_quantity: finalResult.quantity,
          was_defaulted: !result.quantity || result.quantity <= 0,
          original_quantity: result.quantity,
        },
      },
      tags: {
        feature: 'ai',
        action: 'quantity_final',
      },
    });

    logger.info('[analyzeImageForItem] Analysis complete, returning final result', {
      finalName: finalResult.name,
      finalTags: finalResult.tags,
      finalQuantity: finalResult.quantity,
    });
    return finalResult;
  } catch (error) {
    logger.error('[analyzeImageForItem] AI analysis failed', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      imageUri,
      hasExtraInfo: !!extraInfo,
    });

    // Only log to Sentry if it's not already logged (avoid double logging)
    if (error instanceof Error && !error.message.includes('OpenAI API request failed')) {
      logAIError(error, 'analyze', {
        context: {
          imageUri,
          hasExtraInfo: !!extraInfo,
        },
      });
    }

    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to analyze image. Please try again.');
  }
}
