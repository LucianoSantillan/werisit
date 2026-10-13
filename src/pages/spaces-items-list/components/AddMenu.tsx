import { ItemIcon, SpaceIcon } from '../../../shared/components/EntityIcons';
import { Modal, TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { colors } from '../../../shared/theme/colors';

interface AddMenuProps {
  visible: boolean;
  onClose: () => void;
  onCreateSpace: () => void;
  onCreateItem: () => void;
}

export function AddMenu({ visible, onClose, onCreateSpace, onCreateItem }: AddMenuProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
          <TouchableOpacity style={styles.option} onPress={onCreateItem} activeOpacity={0.7}>
            <View style={[styles.iconCircle, styles.iconCircleItem]}>
              <ItemIcon style={styles.icon} />
            </View>
            <View style={styles.optionTexts}>
              <Text style={styles.optionTitle}>{t('addMenu.createItem')}</Text>
              <Text style={styles.optionDescription}>{t('addMenu.createItemDescription')}</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.option} onPress={onCreateSpace} activeOpacity={0.7}>
            <View style={[styles.iconCircle, styles.iconCircleSpace]}>
              <SpaceIcon style={styles.icon} />
            </View>
            <View style={styles.optionTexts}>
              <Text style={styles.optionTitle}>{t('addMenu.createSpace')}</Text>
              <Text style={styles.optionDescription}>{t('addMenu.createSpaceDescription')}</Text>
            </View>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 8,
    paddingHorizontal: 8,
    elevation: 8,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    gap: 16,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleItem: {
    backgroundColor: colors.primaryLight,
  },
  iconCircleSpace: {
    backgroundColor: 'rgba(255, 152, 0, 0.15)',
  },
  icon: {
    fontSize: 24,
  },
  optionTexts: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  optionDescription: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginHorizontal: 12,
  },
});
