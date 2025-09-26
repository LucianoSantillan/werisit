import { useState, useRef } from 'react';
import { useForm } from 'react-hook-form'; // Import react-hook-form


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
    const [metadata, setMetadata] = useState<string>(""); // Metadata state

    // Include getValues from useForm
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
        getValues,  // Added getValues so that consumers can retrieve current form values
    };
};

export default useCreateItemForm;