import { StyleSheet } from 'react-native';
import { colors } from '../../shared/theme/colors';

export const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  spaceTreeModal: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
    width: '100%',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  spaceTreeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  spaceTreeTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.textPrimary,
  },
  spaceTreeCloseButton: {
    fontSize: 28,
    color: colors.textMuted,
    fontWeight: '300',
  },
  spaceTreeScrollView: {
    maxHeight: '100%',
  },
  spaceTreeItem: {
    minHeight: 64,
    justifyContent: 'center',
    paddingVertical: 8,
    paddingRight: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  spaceTreeItemCurrent: {
    backgroundColor: colors.background,
    opacity: 0.6,
  },
  spaceTreeItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  expandButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  expandIcon: {
    fontSize: 14,
    color: colors.textMuted,
  },
  thumbnail: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 12,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  thumbnailIcon: {
    fontSize: 24,
  },
  thumbnailEmoji: {
    fontSize: 22,
  },
  spaceNameContainer: {
    flex: 1,
  },
  spaceTreeName: {
    fontSize: 18,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  spaceTreeId: {
    fontSize: 14,
    color: colors.textMuted,
    fontWeight: '400',
  },
  spaceTreeNameCurrent: {
    color: colors.textMuted,
  },
  currentBadge: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '500',
    marginLeft: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.border,
  },
});
