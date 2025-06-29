'use client';
import AddIcon from "@mui/icons-material/Add";
import { Box, CircularProgress, InputLabel, Skeleton, TextField, Chip, IconButton, Checkbox, FormControlLabel } from "@mui/material";

import styles from "@/apps/web/app/items/edit/[id]/EditItem.module.css";
import { useEditItem } from "@/apps/web/hooks/useEditItem";
import BoxSelector from "components/BoxSelector/BoxSelector";
import ColorSelector from "components/ColorSelector/ColorSelector";
import ImageModal from "components/ImageModal/ImageModal";
import ImagePreview from "components/ImagePreview/ImagePreview";
import ImageUploadButton from "components/ImageUploadButton/ImageUploadButton";
import PageLayout from "components/PageLayout/PageLayout";
import SaveButton from "components/SaveButton/SaveButton";
import SeeMoreSpaceDetailsLink from "components/SeeMoreSpaceDetailsLink/SeeMoreSpaceDetailsLink";


const EditItem: React.FC = () => {
    const {
        t,
        name,
        color,
        toastOpen,
        toastSeverity,
        toastMessage,
        images,
        fileInputRef,
        selectedImage,
        boxId,
        isLoading,
        imagesAreLoading,
        spaces,
        isLoadingEdition,
        newTag,
        handleNameChange,
        handleBlur,
        handleSave,
        handleToastClose,
        handleRemoveImage,
        handleImageChange,
        handleImageClick,
        handleCloseImageModal,
        onSeeSpaceDetails,
        onSpaceClick,
        onClearBox,
        showError,
        handleColorChange,
        tags,
        handleAddTag,
        handleTagRemove,
        setNewTag,
        isOutOfSpace, // Destructure isOutOfSpace state
        toggleOutOfSpace // Destructure toggle function
    } = useEditItem();

    console.log("EditItem component rendered", name, color, boxId, images, tags, isOutOfSpace);

    return (
        <PageLayout
            toastOpen={toastOpen}
            handleToastClose={handleToastClose}
            toastSeverity={toastSeverity}
            toastMessage={toastMessage}
        >
            {isLoading ? (
                <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", flex: 1 }}>
                    <CircularProgress />
                </div>
            ) : (
                <div className={styles.contentContainer}>
                    <ImageModal open={!!selectedImage} imageUrl={selectedImage} handleClose={handleCloseImageModal} />
                    <InputLabel>{t("title")}</InputLabel>
                    <TextField
                        id="outlined-basic"
                        sx={{ width: "400px", maxWidth: "100%" }}
                        variant="outlined"
                        placeholder="Name"
                        value={name}
                        onChange={handleNameChange}
                        onBlur={handleBlur}
                        error={showError}
                        helperText={showError ? "Name is required" : ""}
                    />
                    <ColorSelector color={color} onChange={handleColorChange} />
                    {spaces?.data && <BoxSelector onClear={onClearBox} boxId={boxId} boxes={spaces.data} onSpaceClick={onSpaceClick} />}
                    {boxId && <SeeMoreSpaceDetailsLink onClick={onSeeSpaceDetails} />}
                    <br />
                    <Box sx={{ display: "flex", flexWrap: "wrap", gap: "15px" }}>
                        <ImageUploadButton fileInputRef={fileInputRef} onChange={handleImageChange} sx={{ alignSelf: "flex-start" }} />
                        {imagesAreLoading ? (
                            Array.from(new Array(3)).map((_, index) => (
                                <Skeleton
                                    key={index}
                                    variant="rectangular"
                                    width={200}
                                    height={200}
                                    sx={{ borderRadius: 8 }}
                                />
                            ))
                        ) : (
                            images.map((image, index) => (
                                <ImagePreview
                                    key={image.url}
                                    imageUrl={image.url}
                                    index={index}
                                    onClick={() => handleImageClick(image.url)}
                                    onRemove={() => handleRemoveImage(index, image.id)}
                                />
                            ))
                        )}
                    </Box>
                    <InputLabel>Tags</InputLabel>
                    <Box sx={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
                        {tags.map((tag, index) => (
                            <Chip
                                key={index}
                                label={tag}
                                onDelete={() => handleTagRemove(tag)}
                                color="primary"
                            />
                        ))}
                        <TextField
                            value={newTag}
                            // onChange={(e) => setNewTag(e.target.value)}
                            placeholder="Add a tag"
                            size="small"
                        />
                        <IconButton onClick={handleAddTag} color="primary">
                            <AddIcon />
                        </IconButton>
                    </Box>
                    <FormControlLabel
                        control={
                            <Checkbox
                                checked={isOutOfSpace} // Use the state from useEditItem
                                onChange={(e) => toggleOutOfSpace(e.target.checked)} // Call the toggle function
                            />
                        }
                        label={t("out_of_space")} // Label for the checkbox
                    />
                    <SaveButton onClick={handleSave} loading={isLoadingEdition} disabled={!name} />
                    {/* <Snackbar open={toastOpen} autoHideDuration={3000} onClose={handleToastClose}> */}
                        {/* <Alert  className={styles.snackbarAlert} onClose={handleToastClose} severity={toastSeverity}>
                            {toastMessage}
                        </Alert> */}
                    {/* </Snackbar> */}
                </div>
            )}
        </PageLayout>
    );
};

export default EditItem;