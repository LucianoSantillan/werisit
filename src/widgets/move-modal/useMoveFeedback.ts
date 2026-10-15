import { useTranslation } from 'react-i18next';
import { useAlert } from '../../shared/contexts/AlertContext';
import { itemsStoreHelpers } from '../../entities/item/itemsStore';
import { spacesStore$, spacesStoreHelpers } from '../../entities/space/spacesStore';
import { getSpacePathLabel } from '../../entities/space/breadcrumbHelpers';
import { undoItemMoves, type PlannedItemMove } from './moveHelpers';

const UNDO_DURATION_MS = 6000;

/**
 * Snackbar shown after a move, naming the destination and offering "Undo".
 * Call after the store write; only the latest announced move stays undoable.
 */
export function useMoveFeedback() {
  const { t } = useTranslation();
  const { showAlert } = useAlert();

  const destinationLabel = (spaceId: string | null) =>
    getSpacePathLabel(spaceId, spacesStore$.spaces.get(), t('moveItemModal.home'));

  const announce = (message: string, onUndo: () => void) => {
    showAlert({
      message,
      actionText: t('moveUndo.undo'),
      duration: UNDO_DURATION_MS,
      onAction: onUndo,
    });
  };

  const announceItemsMove = (
    moved: PlannedItemMove[],
    targetSpaceId: string | null,
    singleItemName?: string,
  ) => {
    if (moved.length === 0) return;

    const destination = destinationLabel(targetSpaceId);
    const message =
      moved.length === 1 && singleItemName
        ? t('moveUndo.itemMoved', { name: singleItemName, destination })
        : t('moveUndo.itemsMoved', { count: moved.length, destination });

    announce(message, () => undoItemMoves(moved, itemsStoreHelpers.updateItem));
  };

  const announceSpaceMove = (
    space: { id: string; name: string },
    previousParentId: string | null,
    targetParentId: string | null,
  ) => {
    announce(
      t('moveUndo.spaceMoved', { name: space.name, destination: destinationLabel(targetParentId) }),
      () => spacesStoreHelpers.updateSpace(space.id, { parentSpaceId: previousParentId || undefined }),
    );
  };

  return { announceItemsMove, announceSpaceMove };
}
