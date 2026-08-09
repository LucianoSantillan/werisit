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
    paddingVertical: 12,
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
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 4,
  },
  expandButtonPlaceholder: {
    width: 24,
    height: 24,
    marginRight: 4,
  },
  expandIcon: {
    fontSize: 12,
    color: colors.textMuted,
  },
  spaceTreeIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  spaceNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 6,
  },
  spaceTreeName: {
    fontSize: 16,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  spaceTreeId: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '400',
  },
  spaceTreeNameCurrent: {
    color: colors.textMuted,
  },
  currentBadge: {
    fontSize: 12,
    color: colors.textMuted,
    fontStyle: 'italic',
    marginLeft: 8,
  },
});
