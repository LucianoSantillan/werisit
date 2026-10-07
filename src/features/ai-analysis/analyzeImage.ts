import * as ImageManipulator from 'expo-image-manipulator';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../../shared/lib/firebase';
import { logAIError, logImageError } from '../../shared/lib/error-logging';
import { logger } from '../../shared/lib/file-logger';
import { getCurrentLanguage, type AppLanguage } from '../../i18n';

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

const analyzeItemImageFn = httpsCallable<
  { imageBase64: string; extraInfo: string; language: AppLanguage },
  AIImageAnalysisResult
>(functions, 'analyzeItemImage');

/**
 * Analyzes an image using GPT-4o Vision (via a Cloud Function proxy) and
 * generates a name, tags, and quantity.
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

    const base64Image = await imageUriToBase64(imageUri);
    logger.info('[analyzeImageForItem] Image converted', { base64Length: base64Image.length });

    logger.info('[analyzeImageForItem] Calling analyzeItemImage Cloud Function');
    const { data: result } = await analyzeItemImageFn({
      imageBase64: base64Image,
      extraInfo: extraInfo ?? '',
      language: getCurrentLanguage(),
    });

    logger.info('[analyzeImageForItem] Analysis complete, returning final result', {
      finalName: result.name,
      finalTags: result.tags,
      finalQuantity: result.quantity,
    });

    return {
      name: result.name || 'Unnamed Item',
      tags: result.tags || [],
      quantity: result.quantity && result.quantity > 0 ? result.quantity : 1,
    };
  } catch (error) {
    logger.error('[analyzeImageForItem] AI analysis failed', {
      error: error instanceof Error ? error.message : String(error),
      imageUri,
      hasExtraInfo: !!extraInfo,
    });

    logAIError(error instanceof Error ? error : new Error(String(error)), 'analyze', {
      context: { imageUri, hasExtraInfo: !!extraInfo },
    });

    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to analyze image. Please try again.');
  }
}
