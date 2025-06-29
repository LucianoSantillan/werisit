
// eslint-disable @typescript-eslint/no-unused-vars

import { AlertColor } from "@mui/material";
import { AxiosResponse } from "axios";
import { useRouter } from "next/router";
import { ChangeEvent, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { useSpacesQuery } from "@/apps/web/hooks/api/useBoxesQuery";
import { useGetSpaceById } from "@/apps/web/hooks/api/useGetSpaceById"; // Adjust the import path as needed
import { useQuery as deprecatedUseQuery } from "@/apps/web/hooks/useQuery";
import { editSpaceApiRoute } from "@/apps/web/routeHandlers/editSpace";
import { getSpaceImagesApiRoute } from "@/apps/web/routeHandlers/getImagesSpaces";
import { EditSpaceParams } from "@/apps/web/services/boxes.service";
import { GetImagesOfItemParams, GetImagesOfItemResponse } from "@/apps/web/services/items.service";
import { bufferToBase64, compressItemImage } from "@/apps/web/utils/files";


const EditSpace: React.FC = () => {
    const { t } = useTranslation();
    const router = useRouter();
    const { id: spaceId } = router.query as { id: string };
    const [name, setName] = useState('');
    const [isTouched, setIsTouched] = useState(false);
    const [toastOpen, setToastOpen] = useState(false);
    const [toastSeverity, setToastSeverity] = useState<AlertColor>('success');
    const [toastMessage, setToastMessage] = useState('');
    const [images, setImages] = useState<{ file: File; url: string, id: string, deleted?: boolean }[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [thumbnails, setThumbnails] = useState<{ base64: string | null }[]>([]);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [parentSpaceId, setParentId] = useState<number | undefined>(undefined);

    const {
        isLoading: isLoadingEdition,
        error,
        recall: recallEdition,
    } = deprecatedUseQuery<AxiosResponse, EditSpaceParams>((params) => editSpaceApiRoute(
        {
            id: params?.id || "",
            name: params?.name || "",
            newImages: params?.newImages || [],
            imagesToDeleteIds: params?.imagesToDeleteIds || [],
            wrapperSpaceId: params?.wrapperSpaceId || 0
        }), false)

    const {
        isLoading,
        data: space,
        error: errorQuery,
    } = useGetSpaceById(spaceId);

    useEffect(() => {
        if (space) {
            setName(space.name);
            setImages(space.images.map(image => ({ file: new File([], image.url), url: image.url, id: image.id })));
            setParentId(space.wrapperSpace?.id);
        }
    }, [space]);

    const {
        recall: recallGetImagesOfItem,
    } = deprecatedUseQuery<GetImagesOfItemResponse[], GetImagesOfItemParams>(params => getSpaceImagesApiRoute({ spaceId: Number(params?.itemId) || 0 }), false)

    const { spaces } = useSpacesQuery({ pageNumber: undefined, filterText: undefined });

    useEffect(() => {
        if (!space) return;
        setName(space.name);
        if (space.images.length <= 0) return;
        recallGetImagesOfItem({ itemId: space.id }).then(images => {
            if (!images) return;
            const processedThumbnails = images.map(imageFile => {
                const file = imageFile.file;
                return {
                    base64: `data:image/jpeg;base64,${bufferToBase64(file)}`,
                    imageId: imageFile.imageId
                };
            });
            setImages(processedThumbnails.map(image => ({ file: new File([], ""), url: image.base64, id: image.imageId.toString() })));
            setThumbnails(processedThumbnails);
        });
    }, [space]);

    function handleNameChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void {
        setName(event.target.value);
    }

    const handleBlur = () => {
        setIsTouched(true);
    };

    const showError = isTouched && name === '';

    const handleSave = async () => {
        const newImages = images.filter(image => !image.id).map(image => image.file);
        const imagesToDeleteIds = images.filter(image => image.deleted).map(image => image.id);
        const res = await recallEdition(
            {
                id: spaceId,
                name,
                newImages: newImages,
                imagesToDeleteIds: imagesToDeleteIds.map(id => Number(id)),
                wrapperSpaceId: parentSpaceId || 0
            })
        if (res) {
            setToastMessage("Success!");
            setToastSeverity('success');
            setToastOpen(true);
            return;
        }
        else {
            setToastMessage("An error has occurred");
            setToastSeverity('error');
            setToastOpen(true);
        }
    }

    const handleToastClose = () => {
        setToastOpen(false);
    };

    const handleRemoveImage = (index: number, imageId: string) => {
        const image = images[index];
        if (image.id) {
            setImages(prevImages => prevImages.map(image => image.id === imageId ? { ...image, deleted: true } : image));
        }
        else {
            setImages(prevImages => prevImages.filter((_, i) => i !== index));
        }
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files) {
            let file: File;
            try {
                file = await compressItemImage(event.target.files[0])
                setImages(prevImages => [...prevImages, { id: '', file, url: URL.createObjectURL(file) }]);
            } catch (error) {
                console.error('Error compressing the image:', error);
                return;
            }
            finally {
                event.target.value = '';
            }
        }
    };

    const handleImageClick = (url: string) => {
        setSelectedImage(url);
    };

    const handleCloseImageModal = () => {
        setSelectedImage(null);
    };

    const onSeeSpaceDetails = () => {
        router.push(`/spaces/${parentSpaceId}`);
    }

    const onSpaceClick = (spaceId: number) => {
        setParentId(spaceId);
    };

    const onClearBox = () => {
        setParentId(undefined);
    }

    const handleImageChange = (file: File) => {
        setImages(prevImages => [...prevImages, { id: '', file, url: URL.createObjectURL(file) }]);
    };

    return (<></>
        // <PageLayout
        //     toastOpen={toastOpen}
        //     handleToastClose={handleToastClose}
        //     toastSeverity={toastSeverity}
        //     toastMessage={toastMessage}
        // >
        //     {
        //         isLoading ? (
        //             <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", flex: 1 }}>
        //                 <CircularProgress
        //                 />
        //             </div>
        //         ) : (
        //             <div className={styles.contentContainer}>
        //                 <ImageModal
        //                     open={!!selectedImage}
        //                     imageUrl={selectedImage}
        //                     handleClose={handleCloseImageModal}
        //                 />

        //                 <InputLabel>Id</InputLabel>
        //                 <TextField
        //                     value={spaceId}
        //                     variant="outlined"
        //                     fullWidth
        //                     disabled
        //                     InputProps={{
        //                         readOnly: true,
        //                     }}
        //                 />
        //                 <InputLabel>{t('name')}</InputLabel>
        //                 <TextField
        //                     id="outlined-basic"
        //                     sx={{
        //                         width: "400px", maxWidth: "100%"
        //                     }}
        //                     variant="outlined"
        //                     placeholder='Name'
        //                     value={name}
        //                     onChange={handleNameChange}
        //                     onBlur={handleBlur}
        //                     error={showError}
        //                     helperText={showError ? "Name is required" : ""}
        //                 />
        //                  {/* @ts-ignore */}
        //                 {spaces?.data && <BoxSelector onClear={onClearBox} label={t("select_box")} boxId={parentSpaceId} boxes={spaces.data} onSpaceClick={onSpaceClick} />}

        //                 {parentSpaceId && <SeeMoreSpaceDetailsLink onClick={onSeeSpaceDetails} />}

        //                 <Box sx={{ display: "flex", flexWrap: "wrap", gap: "15px" }}>
        //                     <ImageUploadButton fileInputRef={fileInputRef} onChange={handleImageChange} sx={{ alignSelf: "flex-start" }} />
        //                     {images.map((image, index) => (
        //                         <ImagePreview
        //                             key={image.url}
        //                             imageUrl={image.url}
        //                             index={index}
        //                             onRemove={() => handleRemoveImage(index, image.id)}
        //                         />
        //                     ))}
        //                 </Box>
        //                 <SaveButton onClick={handleSave} disabled={!name} loading={isLoadingEdition} />
        //                 <Snackbar
        //                     open={toastOpen}
        //                     autoHideDuration={3000}
        //                     onClose={handleToastClose}
        //                 >
        //                     <Alert
        //                         className={styles.snackbarAlert}
        //                         onClose={handleToastClose}
        //                         severity={toastSeverity}
        //                     >
        //                         {toastMessage}
        //                     </Alert>
        //                 </Snackbar>
        //             </div>
        //         )}
        // </PageLayout>
    );
}

export default EditSpace;