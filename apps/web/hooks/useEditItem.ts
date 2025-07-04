import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useTranslation } from "next-i18next";
import { useState, useEffect, ChangeEvent } from "react";

import { useSpacesQuery } from "@/apps/web/hooks/api/useBoxesQuery";
import { getItemByIdApiRoute } from "@/apps/web/routeHandlers/getItemById";
import { editItemApiRoute } from "@/infrastructure/items/api/editItem";



export const useEditItem = () => {
    const params = useParams();
    const itemId = (params?.id || '') as string; // Access the dynamic route parameter
    const [name, setName] = useState('');
    const [isTouched, setIsTouched] = useState(false);
    const [boxId, setBoxId] = useState<number | undefined>(undefined);
    const { t } = useTranslation();
    const [color, setColor] = useState<string | null>(null);
    const [tags, setTags] = useState<string[]>([]);
    const [isOutOfSpace, setIsOutOfSpace] = useState(false); // New state to track "Out of Space"

    const { data: item, isLoading } = useQuery({
        queryKey: ['item', itemId ?? ""],
        queryFn: () => getItemByIdApiRoute({ id: itemId }),
        enabled: !!itemId,
    });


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
    
            },
            onError: () => {
               
            },
        });

    useEffect(() => {
        if (item) {
            setName(item.name);
        }
    }, [item]);


    const { spaces } = useSpacesQuery({ pageNumber: undefined, filterText: undefined });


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
            newImages: [],
            imagesToDeleteIds: [],
            spaceId: boxId || 0, // Space ID remains unchanged
            color: color || "",
            tags,
            isOutOfSpace, // Include "Out of Space" status in the save logic if needed
        });
    };

    const onSpaceClick = (spaceId: number) => {
        setBoxId(spaceId);
    };

    const onClearBox = () => {
        setBoxId(undefined);
    };

    return {
        t,
        name,
        boxId,
        isLoading,
        spaces,
        isLoadingEdition,
        handleNameChange,
        handleBlur,
        handleSave,
        onSpaceClick,
        onClearBox,
        showError: isTouched && name === '',
    };
};