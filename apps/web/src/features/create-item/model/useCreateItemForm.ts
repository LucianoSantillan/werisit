import { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';

import { CreateItemForm } from './types';

const empty: CreateItemForm = {
    name: '',
};

export const useCreateItemForm = () => {
    const [form, setForm] = useState<CreateItemForm>(empty);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [metadata, setMetadata] = useState<string>("");

    const { control, handleSubmit, setValue, watch, getValues } = useForm({
        defaultValues: empty,
    });

    return {
        form,
        errorMessage,
        fileInputRef,
        metadata,
        setMetadata,
        control,
        setValue,
        getValues,
    };
};