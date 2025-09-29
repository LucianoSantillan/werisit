import { showSuccessToast, showErrorToast } from '@fordevreason/ui/components/feedback/toastUtils';
import { useParams } from "next/navigation";
import { useTranslation } from 'react-i18next';
import { useState, useEffect, ChangeEvent } from "react";


import { useEditItemMutation, useGetItemByIdQuery } from '../api/editItemApi';

export const useEditItem = () => {
    const itemId = (useParams()?.id.toString() || '')
    const [name, setName] = useState('');
    const [isTouched, setIsTouched] = useState(false);
    const { data: item, isLoading } = useGetItemByIdQuery(itemId);
    const { t } = useTranslation();

    const { mutate: editItem, isPending: isLoadingEdition } = useEditItemMutation({
        onSuccess: () => {
            showSuccessToast(t('Item updated successfully'));
        },
        onError: () => {
            showErrorToast(t('Failed to update item'));
        },
    });

    useEffect(() => {
        if (item) {
            setName(item.name);
        }
    }, [item]);

    const handleNameChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void => {
        setName(event.target.value);
    };

    const handleBlur = () => {
        setIsTouched(true);
    };

    const handleSave = async () => {
        editItem({
            id: itemId,
            name: name,
        });
    };

    return {
        t,
        name,
        isLoading,
        isLoadingEdition,
        handleNameChange,
        handleBlur,
        handleSave,
        showError: isTouched && name === '',
    };
};