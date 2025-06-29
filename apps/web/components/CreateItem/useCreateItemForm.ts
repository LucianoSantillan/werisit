import { SelectChangeEvent } from '@mui/material';
import { useState, useRef } from 'react';
import { useForm } from 'react-hook-form'; // Import react-hook-form

import useImageMetadata from '@/apps/web/hooks/useImageMetadata';
import { uuid } from '@/apps/web/utils/uuid';
import { Tag } from '@/domainOLD/valueObjects/Tag';
import { Tags } from '@/domainOLD/valueObjects/Tags';

import { CreateItemForm } from './models';

// Define an empty form object
const empty: CreateItemForm = {
    name: '',
    tags: Tags.createEmpty(),
    color: '',
    images: [],
    spaceId: undefined,
    newTag: '',
    metadata: '',
};

const useCreateItemForm = () => {
    const [form, setForm] = useState<CreateItemForm>(empty);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { fetchImageMetadata } = useImageMetadata();
    const [metadata, setMetadata] = useState<string>(""); // Metadata state

    // Include getValues from useForm
    const { control, handleSubmit, setValue, watch, getValues } = useForm({
        defaultValues: empty,
    });

    const newTag = watch("newTag"); // Watch the value of newTag

    const handleColorChange = (event: SelectChangeEvent<string>) => {
        const color = event.target.value as string;
        setValue('color', color);
    };

    const handleImageChange = async (file: File) => {
        if (form.images.length === 0) {
            try {
                const metadata2 = await fetchImageMetadata(file, metadata);
                if (metadata2) {
                    updateFormDetails(metadata2);
                }
            } catch (error) {
                setErrorMessage("Failed to process the image.");
            }
        }
    };

    const updateFormDetails = (metadata: { title: string; tags: string[]; color: string }) => {
        const tags = Tags.createFromStrings(metadata.tags);
        if (tags.error) { return setErrorMessage(tags.error); }

        setForm(prev => ({
            ...prev,
            name: metadata.title,
            tags: tags.value,
            color: metadata.color,
        }));
    };

    const onClearSpace = () => setForm(prev => ({ ...prev, spaceId: undefined }));

    const onSpaceClick = (spaceId: number) => setForm(prev => ({ ...prev, spaceId }));

    const handleAddTag = () => {
        console.log("Starting handleAddTag. Current form state:", form);

        const tag = Tag.create(uuid(), newTag); // Use the watched value of newTag
        console.log("Tag creation result:", tag);

        if (tag.error) {
            console.error("Error creating the tag:", tag.error);
            return setErrorMessage(tag.error);
        }

        console.log("Tag created successfully:", tag.value);

        const addResult = form.tags.add(tag.value);
        console.log("Result of adding tag to form.tags:", addResult);

        if (addResult.error) {
            console.error("Error adding the tag to the form:", addResult.error);
            return setErrorMessage(addResult.error);
        }

        console.log("Tag added successfully. Updated tags:", addResult.value);

        setForm(prev => ({
            ...prev,
            tags: addResult.value,
        }));

        // Clear the newTag field in react-hook-form
        setValue("newTag", "");
    };

    const handleTagRemove = (tagToRemove: Tag) => {
        const newTags = form.tags.remove(tagToRemove);
        setForm(prev => ({
            ...prev,
            tags: newTags.value,
        }));
    };

    return {
        form,
        errorMessage,
        fileInputRef,
        metadata,
        setMetadata,
        control, 
        handleImageChange,
        onClearSpace,
        onSpaceClick,
        handleAddTag,
        handleTagRemove,
        handleColorChange,
        setValue,
        getValues,  // Added getValues so that consumers can retrieve current form values
    };
};

export default useCreateItemForm;