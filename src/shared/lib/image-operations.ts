import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Directory, File, Paths } from 'expo-file-system';
import ExpoImageCropTool from '@bsky.app/expo-image-crop-tool';
import { logImageError } from './error-logging';
import { logger } from '../../shared/lib/file-logger';
import i18n from '../../i18n';

/**
 * Compress and resize image for storage and AI analysis
 * Reduces storage space and OpenAI API costs
 * Saves to permanent app-private storage to survive app rebuilds
 */
export const compressImage = async (uri: string): Promise<string> => {
  try {
    // Resize to 512px to save storage and reduce AI costs
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 512 } }], // Height auto-calculated
      {
        format: ImageManipulator.SaveFormat.JPEG,
        compress: 0.7,
      }
    );

    // Copy to permanent storage to survive app rebuilds
    // Paths.document persists across app rebuilds and is private to the app
    const filename = `${Date.now()}_${Math.random().toString(36).substring(7)}.jpg`;

    // Ensure images directory exists
    const imagesDir = new Directory(Paths.document, 'images');
    if (!imagesDir.exists) {
      imagesDir.create();
    }

    // Copy compressed image from temp cache to permanent storage
    const tempFile = new File(result.uri);
    const permanentFile = new File(imagesDir, filename);
    tempFile.copy(permanentFile);

    return permanentFile.uri;
  } catch (error) {
    logger.error('Image compression failed', { error, originalUri: uri });
    logImageError(error, 'compress', {
      context: { originalUri: uri },
    });
    Alert.alert(
      i18n.t('imageOperations.compressionErrorTitle'),
      i18n.t('imageOperations.compressionErrorMessage')
    );
    // If compression fails, return original URI
    return uri;
  }
};

/**
 * Pick an image from the device's media library
 * @returns The compressed image URI, or null if cancelled
 */
export const pickImageFromLibrary = async (): Promise<string | null> => {
  try {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permissionResult.granted === false) {
      logger.warn('Media library permission denied');
      Alert.alert(
        i18n.t('imageOperations.permissionRequiredTitle'),
        i18n.t('imageOperations.mediaLibraryPermissionMessage')
      );
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
    });

    if (!result.canceled) {
      // Compress image to reduce storage and AI costs
      const compressedImage = await compressImage(result.assets[0].uri);
      return compressedImage;
    }

    return null;
  } catch (error) {
    logger.error('Failed to pick image from library', { error });
    Alert.alert(
      i18n.t('imageOperations.pickErrorTitle'),
      i18n.t('imageOperations.pickImageErrorMessage')
    );
    return null;
  }
};

/**
 * Take a photo using the device's camera
 * @returns The compressed image URI, or null if cancelled
 */
export const takePhotoWithCamera = async (): Promise<string | null> => {
  try {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

    if (permissionResult.granted === false) {
      logger.warn('Camera permission denied');
      Alert.alert(
        i18n.t('imageOperations.permissionRequiredTitle'),
        i18n.t('imageOperations.cameraPermissionMessage')
      );
      return null;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 1,
    });

    if (!result.canceled) {
      // Compress image to reduce storage and AI costs
      const compressedImage = await compressImage(result.assets[0].uri);
      return compressedImage;
    }

    return null;
  } catch (error) {
    logger.error('Failed to take photo with camera', { error });
    Alert.alert(
      i18n.t('imageOperations.pickErrorTitle'),
      i18n.t('imageOperations.takePhotoErrorMessage')
    );
    return null;
  }
};

/**
 * Open an on-demand crop step on an already-picked image
 * User controls the crop bounds freely (no forced aspect ratio)
 * @param uri The image to crop
 * @returns The compressed, cropped image URI, or null if cancelled/failed
 */
export const cropImage = async (uri: string): Promise<string | null> => {
  try {
    const result = await ExpoImageCropTool.openCropperAsync({ imageUri: uri });
    return await compressImage(result.path);
  } catch (error) {
    logger.warn('Image crop cancelled or failed', { error });
    logImageError(error, 'crop', {
      context: { originalUri: uri },
    });
    return null;
  }
};

/**
 * Show an alert to let user choose between taking a photo or picking from library
 * @param onImageSelected Callback when an image is selected
 */
export const showImagePickerOptions = (onImageSelected: (uri: string) => void): void => {
  Alert.alert(
    'Select Photo',
    'Choose an option',
    [
      {
        text: 'Take Photo',
        onPress: async () => {
          try {
            const uri = await takePhotoWithCamera();
            if (uri) {
              onImageSelected(uri);
            }
          } catch (error) {
            logger.error('Error in image picker - take photo', { error });
          }
        },
      },
      {
        text: 'Choose from Library',
        onPress: async () => {
          try {
            const uri = await pickImageFromLibrary();
            if (uri) {
              onImageSelected(uri);
            }
          } catch (error) {
            logger.error('Error in image picker - choose from library', { error });
          }
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]
  );
};

/**
 * Delete an image file from permanent storage
 * Call this when removing/clearing images to prevent storage leaks
 * @param imageUri The URI of the image to delete
 */
export const deleteImageFile = async (imageUri: string): Promise<void> => {
  try {
    if (!imageUri) return;

    const imageFile = new File(imageUri);

    // Only delete if it's in our app's document directory (check with uri string)
    // Don't delete external images or images from other sources
    if (imageUri.includes(Paths.document.uri) && imageFile.exists) {
      imageFile.delete();
    }
  } catch (error) {
    logger.error('Failed to delete image file', { error, imageUri });
    logImageError(error, 'delete', {
      context: { imageUri },
    });
    // Don't throw - deletion failure shouldn't break the app
  }
};

/**
 * Delete multiple image files from permanent storage
 * @param imageUris Array of image URIs to delete
 */
export const deleteImageFiles = async (imageUris: string[]): Promise<void> => {
  try {
    if (!imageUris || imageUris.length === 0) return;

    await Promise.all(imageUris.map(uri => deleteImageFile(uri)));
  } catch (error) {
    logger.error('Failed to delete multiple image files', { error, imageCount: imageUris?.length });
    // Don't throw - deletion failure shouldn't break the app
  }
};
