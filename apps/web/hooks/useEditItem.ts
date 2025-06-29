import { AlertColor, SelectChangeEvent } from "@mui/material";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { useTranslation } from "next-i18next";
import { useState, useEffect, useRef, ChangeEvent } from "react";

import { useSpacesQuery } from "@/apps/web/hooks/api/useBoxesQuery";
import { getItemImagesApiRoute } from "@/apps/web/routeHandlers/getImagesOfItems";
import { getItemByIdApiRoute } from "@/apps/web/routeHandlers/getItemById";
import { bufferToBase64 } from "@/apps/web/utils/files";
import { editItemApiRoute } from "@/infrastructure/items/api/editItem";



export const useEditItem = () => {
    const router = useRouter();
    const params = useParams();
    const itemId = (params?.id || '') as string; // Access the dynamic route parameter
    const [name, setName] = useState('');
    const [isTouched, setIsTouched] = useState(false);
    const [toastOpen, setToastOpen] = useState(false);
    const [toastSeverity, setToastSeverity] = useState<AlertColor>('success');
    const [toastMessage, setToastMessage] = useState('');
    const [images, setImages] = useState<{ file: File; url: string; id: string; deleted?: boolean }[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [boxId, setBoxId] = useState<number | undefined>(undefined);
    const { t } = useTranslation();
    const [color, setColor] = useState<string | null>(null);
    const [tags, setTags] = useState<string[]>([]);
    const [newTag, setNewTag] = useState<string>("");
    const [isOutOfSpace, setIsOutOfSpace] = useState(false); // New state to track "Out of Space"

    const { data: item, error: errorQuery, isLoading, refetch: recall } = useQuery({
        queryKey: ['item', itemId ?? ""],
        queryFn: () => getItemByIdApiRoute({ id: itemId }),
        enabled: !!itemId,
    });

    console.log("Item data:", item);

    const { data: imagesFromBackend, refetch: recallGetImagesOfItem, isLoading: imagesAreLoading } = useQuery({
        queryKey: ['itemImages', itemId],
        queryFn: () => getItemImagesApiRoute({ itemId: Number(itemId) }),
        staleTime: 1000 * 60 * 5, // 5 minutes
        enabled: false,
    });

    const newImages = images.filter(image => !image.id).map(image => image.file);
    const imagesToDeleteIds = images.filter(image => image.deleted).map(image => image.id);

    const { mutate: editItem, isPending: isLoadingEdition } = useMutation({
            mutationFn: (params: {
                id: string;
                name: string;
                newImages: File[];
                imagesToDeleteIds: number[];
                spaceId: number;
                color?: string;
                tags?: string[];
                isOutOfSpace: boolean;
            }) => editItemApiRoute(params),
            onSuccess: () => {
                setToastMessage("Success!");
                setToastSeverity('success');
                setToastOpen(true);
            },
            onError: () => {
                setToastMessage("An error has occurred");
                setToastSeverity('error');
                setToastOpen(true);
            },
        });

    useEffect(() => {
        if (item) {
            setName(item.name.getValue());
            setBoxId(item.spaceId);
            setColor(item.color || null);
            setTags(item.newTags?.value.map(tag => tag) || []);
            setIsOutOfSpace(item.isOutOfSpace); // Initialize "Out of Space" based on spaceId
        }
    }, [item]);

    useEffect(() => {
        if (!item) return;
        setName(item.name.getValue());
        if (!item.hasImages()) return;
        recallGetImagesOfItem();
    }, [item]);

    useEffect(() => {
        if (imagesAreLoading) return;
        if (imagesFromBackend) {
            const processedThumbnails = imagesFromBackend.map(imageFile => {
                const file = imageFile.file;
                return {
                    base64: `data:image/jpeg;base64,${bufferToBase64(file)}`,
                    imageId: imageFile.imageId,
                };
            });
            setImages(processedThumbnails.map(image => ({ file: new File([], ""), url: image.base64, id: image.imageId.toString() })));
        }
        if (errorQuery) {
            setToastMessage("An error has occurred when loading images");
            setToastSeverity('error');
            setToastOpen(true);
        }
    }, [imagesAreLoading]);

    const { spaces } = useSpacesQuery({ pageNumber: undefined, filterText: undefined });

    const handleAddTag = () => {
        if (newTag.trim() && !tags.includes(newTag.trim())) {
            setTags((prevTags) => [...prevTags, newTag.trim()]);
            setNewTag("");
        }
    };

    const handleNameChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void => {
        setName(event.target.value);
    };

    const handleBlur = () => {
        setIsTouched(true);
    };

    const toggleOutOfSpace = (checked: boolean) => {
        setIsOutOfSpace(checked);
        if (checked) {
            console.log("Item marked as out of space");
        } else {
            console.log("Item unmarked as out of space");
        }
    };

    const handleSave = async () => {
        editItem({
            id: itemId,
            name: name,
            newImages: newImages || [],
            imagesToDeleteIds: imagesToDeleteIds.map(id => Number(id)),
            spaceId: boxId || 0, // Space ID remains unchanged
            color: color || "",
            tags,
            isOutOfSpace, // Include "Out of Space" status in the save logic if needed
        });
    };

    const handleToastClose = () => {
        setToastOpen(false);
    };

    const handleRemoveImage = (index: number, imageId: string) => {
        const image = images[index];
        if (image.id) {
            setImages(prevImages => prevImages.map(image => image.id === imageId ? { ...image, deleted: true } : image));
        } else {
            setImages(prevImages => prevImages.filter((_, i) => i !== index));
        }
    };

    const handleImageChange = (file: File) => {
        setImages(prevImages => [...prevImages, { id: '', file, url: URL.createObjectURL(file) }]);
    };

    const handleImageClick = (url: string) => {
        setSelectedImage(url);
    };

    const handleCloseImageModal = () => {
        setSelectedImage(null);
    };

    const onSeeSpaceDetails = () => {
        router.push(`/spaces/${item?.spaceId}`);
    };

    const onSpaceClick = (spaceId: number) => {
        setBoxId(spaceId);
    };

    const onClearBox = () => {
        setBoxId(undefined);
    };

    const handleColorChange = (event: SelectChangeEvent<string>) => {
        setColor(event.target.value as string);
    };

    const handleTagRemove = (tagToRemove: string) => {
        setTags((prevTags) => prevTags.filter((tag) => tag !== tagToRemove));
    };

    return {
        t,
        name,
        isTouched,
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
        color,
        tags,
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
        handleColorChange,
        handleTagRemove,
        setNewTag,
        handleAddTag,
        showError: isTouched && name === '',
        isOutOfSpace,
        toggleOutOfSpace,
    };
};