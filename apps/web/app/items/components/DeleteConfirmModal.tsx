import { useCallback } from 'react';
import ConfirmDialog from '@fordevreason/ui/components/overlay/ConfirmDialog/ConfirmDialog';
import { useItemsViewModel } from '../useItemsViewModel';

interface DeleteConfirmModalProps {
  itemId: number;
  close: () => void;
}

const DeleteConfirmModal = ({ itemId, close }: DeleteConfirmModalProps) => {
  const { t, recall, deleteItemMutation } = useItemsViewModel();
  const { mutateAsync } = deleteItemMutation || {};

  const handleConfirm = useCallback(async () => {
    if (!mutateAsync) return;
    try {
      await mutateAsync(itemId);
      recall();
      close();
    } catch {
      close();
    }
  }, [itemId, mutateAsync, recall, close]);

  return (
    <ConfirmDialog
      open={true}
      title={t ? t('Are you sure you want to delete this item?') : 'Are you sure you want to delete this item?'}
      onConfirm={handleConfirm}
      onCancel={close}
    >
      {t ? t('This action cannot be undone.') : 'This action cannot be undone.'}
    </ConfirmDialog>
  );
};

export default DeleteConfirmModal;
