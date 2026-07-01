import { Modal, TouchableOpacity, Text, Image } from 'react-native';
import { styles } from './FullScreenImageModal.styles';

export interface FullScreenImageModalProps {
  visible: boolean;
  imageUrl: string | null;
  onClose: () => void;
}

export function FullScreenImageModal({ visible, imageUrl, onClose }: FullScreenImageModalProps) {
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.fullScreenImageModal}
        onPress={onClose}
        activeOpacity={1}
      >
        {imageUrl && (
          <Image
            source={{ uri: imageUrl }}
            style={styles.fullScreenImage}
            resizeMode="contain"
          />
        )}
        <TouchableOpacity
          style={styles.closeButton}
          onPress={onClose}
        >
          <Text style={styles.closeButtonText}>✕</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}
