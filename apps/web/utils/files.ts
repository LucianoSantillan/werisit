import imageCompression from 'browser-image-compression';

import { ImageFile } from "@/apps/web/services/items.service";

export function bufferToBase64(data: ImageFile): string {
  let buffer: Buffer;
  if (data && data.type === 'Buffer' && Array.isArray(data.data)) {
    buffer = Buffer.from(data.data);
  } else {
    console.error("Invalid data type:", data);
    return "";
  }
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

export const compressItemImage = async (file: File): Promise<File> => {
  const options = {
    maxSizeMB: 0.05, // Slightly increase the target size in MB
    useWebWorker: true,
    initialQuality: 0.7, // Set initial quality (0 to 1, higher is better quality)
  };

  try {
    return await imageCompression(file, options);
  } catch (error) {
    console.error('Error compressing the image:', error);
    throw error;
  }
};