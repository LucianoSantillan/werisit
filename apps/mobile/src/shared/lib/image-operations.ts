import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Directory, File, Paths } from 'expo-file-system';

/**
 * Compress and resize image for storage and AI analysis
 * Reduces storage space and OpenAI API costs
 * Saves to permanent app-private storage to survive app rebuilds
 */
export const compressImage = async (uri: string): Promise<string> => {
  try {
    console.log('[compressImage] Original image URI:', uri);

    // Resize to 512px to save storage and reduce AI costs
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 512 } }], // Height auto-calculated
      {
        format: ImageManipulator.SaveFormat.JPEG,
        compress: 0.7,
      }
    );

    console.log('[compressImage] Compressed image (temp):', {
      uri: result.uri,
      width: result.width,
      height: result.height,
    });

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

    const permanentUri = permanentFile.uri;
    console.log('[compressImage] Saved to permanent storage:', permanentUri);

    return permanentUri;
  } catch (error) {
    console.error('[compressImage] Error compressing image:', error);
    // If compression fails, return original URI
    return uri;
  }
};

/**
 * Pick an image from the device's media library
 * @returns The compressed image URI, or null if cancelled
 */
export const pickImageFromLibrary = async (): Promise<string | null> => {
  const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (permissionResult.granted === false) {
    Alert.alert('Permission Required', 'Permission to access camera roll is required!');
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  });

  if (!result.canceled) {
    // Compress image to reduce storage and AI costs
    const compressedImage = await compressImage(result.assets[0].uri);
    return compressedImage;
  }

  return null;
};

/**
 * Take a photo using the device's camera
 * @returns The compressed image URI, or null if cancelled
 */
export const takePhotoWithCamera = async (): Promise<string | null> => {
  const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

  if (permissionResult.granted === false) {
    Alert.alert('Permission Required', 'Permission to access camera is required!');
    return null;
  }

  const result = await ImagePicker.launchCameraAsync({
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  });

  if (!result.canceled) {
    // Compress image to reduce storage and AI costs
    const compressedImage = await compressImage(result.assets[0].uri);
    return compressedImage;
  }

  return null;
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
          const uri = await takePhotoWithCamera();
          if (uri) {
            onImageSelected(uri);
          }
        },
      },
      {
        text: 'Choose from Library',
        onPress: async () => {
          const uri = await pickImageFromLibrary();
          if (uri) {
            onImageSelected(uri);
          }
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]
  );
};
