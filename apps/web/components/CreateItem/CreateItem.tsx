import AddIcon from "@mui/icons-material/Add";
import { InputLabel, TextField, Box, Chip, IconButton } from '@mui/material';
import React, { FC } from 'react';
import { Controller } from 'react-hook-form'; // Import Controller

import BoxSelector from 'components/BoxSelector/BoxSelector';
import ColorSelector from 'components/ColorSelector/ColorSelector';
import useCreateItem from 'components/CreateItem/useCreateItem';
import ImagePreview from 'components/ImagePreview/ImagePreview';
import ImageUploadButton from 'components/ImageUploadButton/ImageUploadButton';

import { ErrorBoundary } from '../ErrorBoundary/ErrorBoundary';
import FormTitle from '../FormTitle/FormTitle';
import SaveButton from '../SaveButton/SaveButton';



export const CREATE_ITEM_DATA_TEST_ID = "CreateItem";

const CreateItem: FC = () => {
    const {
        form,
        fileInputRef,
        boxes,
        isPending,
        control,
        saveItem,
        handleImageChange,
        handleTagRemove,
        handleAddTag,
    } = useCreateItem();
    console.log({boxes, form});

    return (
        <Box data-testid={CREATE_ITEM_DATA_TEST_ID}>
            <ErrorBoundary>
                <FormTitle title="Create Item" />
                <InputLabel>Name</InputLabel>
                <Controller
                    name="name"
                    control={control}
                    render={({ field }) => (
                        <TextField
                            {...field}
                            id="outlined-basic"
                            variant="outlined"
                            autoComplete="off"
                        />
                    )}
                />

                    <Controller
                        name="color"
                        control={control}
                        render={({ field }) => (
                            <ColorSelector
                                color={field.value}
                                onChange={(event) => field.onChange(event.target.value)}
                            />
                        )}
                    />
                <InputLabel>Tags</InputLabel>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
                    {form.tags.tags.map((tag, index) => (
                        <Chip
                            key={index}
                            label={tag.getValue()}
                            onDelete={() => handleTagRemove(tag)}
                            color="primary"
                        />
                    ))}
                    <Controller
                        name="newTag"
                        control={control}
                        render={({ field }) => (
                            <TextField
                                {...field}
                                placeholder="Add a tag"
                                size="small"
                                onChange={(event) => {
                                    field.onChange(event.target.value);
                                }}
                            />
                        )}
                    />
                    <IconButton onClick={handleAddTag} color="primary">
                        <AddIcon />
                    </IconButton>
                </Box>
                <InputLabel>Metadata for Image Recognition</InputLabel>
                <Controller
                    name="metadata"
                    control={control}
                    render={({ field }) => (
                        <TextField
                            {...field}
                            placeholder="Enter metadata to improve recognition"
                            multiline
                            rows={3}
                            fullWidth
                        />
                    )}
                />
                {boxes?.data && (
                    <Controller
                        name="spaceId"
                        control={control}
                        render={({ field }) => (
                            <BoxSelector
                                boxId={field.value}
                                boxes={boxes.data}
                                onSpaceClick={(spaceId) => field.onChange(spaceId)} // Update react-hook-form value
                                onClear={() => field.onChange(undefined)} // Clear space selection
                            />
                        )}
                    />
                )}
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: "15px" }}>
                    <ImageUploadButton
                        fileInputRef={fileInputRef}
                        onChange={handleImageChange}
                        sx={{ alignSelf: "flex-start" }}
                    />
                    <Controller
                        name="images"
                        control={control}
                        render={({ field }) => (
                            <>
                                {field.value.map((image: { file: File; url: string }, index: number) => (
                                    <ImagePreview
                                        key={image.url}
                                        imageUrl={image.url}
                                        index={index}
                                        onRemove={() => {
                                            const updatedImages = field.value.filter((_, i) => i !== index);
                                            field.onChange(updatedImages);
                                        }}
                                    />
                                ))}
                            </>
                        )}
                    />
                </Box>
                <SaveButton onClick={saveItem} 
                disabled={false} 
                loading={isPending} />
            </ErrorBoundary>
        </Box>
    );
};

export default CreateItem;