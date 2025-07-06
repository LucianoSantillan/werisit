import { useCallback } from 'react';
import ConfirmDialog from '@fordevreason/ui/components/overlay/ConfirmDialog/ConfirmDialog';
import { useItemsViewModel } from '../useItemsViewModel';
import { showSuccessToast, showErrorToast } from '@/apps/web/utils/toastUtils';
import { useTranslation } from 'react-i18next';
import { useItemsQuery } from '../hooks/useItemsQuery';
import { useMutation } from '@tanstack/react-query';
import { AxiosResponse } from 'axios';
import { deleteItemApiRoute } from '@/routeHandlers/deleteItem';
import { useParsedSearchParams } from '@/hooks/useParsedSearchParams';

interface DeleteConfirmModalProps {
    itemId: number;
    close: () => void;
}

const DeleteConfirmModal = ({ itemId, close }: DeleteConfirmModalProps) => {

    const { boxId, page, filterText } = useParsedSearchParams();
     const deleteItemMutation = useMutation<AxiosResponse, Error, number>({
        mutationFn: (id) => deleteItemApiRoute({ id }),
    });
    const { refetch: recall } = useItemsQuery(boxId, page, filterText);
    const { t } = useTranslation();
    const { mutateAsync } = deleteItemMutation || {};

    const handleConfirm = useCallback(async () => {
        console.log(mutateAsync)
        if (!mutateAsync) return;
        try {
            await mutateAsync(itemId);
            showSuccessToast(t ? t('item_deleted_successfully') : 'Item deleted successfully');
            recall();
            close();
        } catch {
            showErrorToast(t ? t('error_occurred') : 'Error occurred');
            close();
        }
    }, [itemId, mutateAsync, recall, close, t]);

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
