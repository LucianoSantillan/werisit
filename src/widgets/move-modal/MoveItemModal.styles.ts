import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  spaceTreeModal: {
    backgroundColor: '#fff',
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
    borderBottomColor: '#e0e0e0',
  },
  spaceTreeTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  spaceTreeCloseButton: {
    fontSize: 28,
    color: '#666',
    fontWeight: '300',
  },
  spaceTreeScrollView: {
    maxHeight: '100%',
  },
  spaceTreeItem: {
    paddingVertical: 12,
    paddingRight: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  spaceTreeItemCurrent: {
    backgroundColor: '#f5f5f5',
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
    color: '#666',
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
    color: '#333',
    fontWeight: '500',
  },
  spaceTreeId: {
    fontSize: 13,
    color: '#666',
    fontWeight: '400',
  },
  spaceTreeNameCurrent: {
    color: '#999',
  },
  currentBadge: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
    marginLeft: 8,
  },
});
