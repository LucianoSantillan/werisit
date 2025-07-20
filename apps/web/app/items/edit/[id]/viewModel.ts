import { useMutation } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useTranslation } from "next-i18next";
import { useState, useEffect, ChangeEvent } from "react";

import { showSuccessToast, showErrorToast } from '@fordevreason/ui/components/feedback/toastUtils';
import { editItem as editItemInfra } from "@/infrastructure/http/browser/items/editItem";

import { useGetItemById } from "../../../../presentation/http/items/query/useGetItemById";


export const useEditItem = () => {
    const itemId = (useParams()?.id.toString() || '')
    const [name, setName] = useState('');
    const [isTouched, setIsTouched] = useState(false);
    const { data: item, isLoading } = useGetItemById(itemId);
    const { t } = useTranslation();

    const { mutate: editItem, isPending: isLoadingEdition } = useMutation({
            mutationFn: (params: {
                id: string;
                name: string;
            }) => editItemInfra(params),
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