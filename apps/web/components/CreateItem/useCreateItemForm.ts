import { SelectChangeEvent } from '@mui/material';
import { useState, useRef } from 'react';
import { useForm } from 'react-hook-form'; // Import react-hook-form

import useImageMetadata from '@/apps/web/hooks/useImageMetadata';
import { uuid } from '@/apps/web/utils/uuid';

import { CreateItemForm } from './models';

interface Item {
    name: string;
}
// Define an empty form object
const empty: Item = {
    name: '',
};

const useCreateItemForm = () => {
    const [form, setForm] = useState<Item>(empty);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { fetchImageMetadata } = useImageMetadata();
    const [metadata, setMetadata] = useState<string>(""); // Metadata state

    // Include getValues from useForm
    const { control, handleSubmit, setValue, watch, getValues } = useForm({
        defaultValues: empty,
    });

    const updateFormDetails = (metadata: { title: string;}) => {
        setForm(prev => ({
            ...prev,
            name: metadata.title,
        }));
    };


    return {
        form,
        errorMessage,
        fileInputRef,
        metadata,
        setMetadata,
        control, 
        setValue,
        getValues,  // Added getValues so that consumers can retrieve current form values
    };
};

export default useCreateItemForm;