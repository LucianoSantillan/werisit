import { Item } from "@/domainOLD/aggregates/Item";
import { Space } from "@/domainOLD/aggregates/Space";
import { Color } from "@/domainOLD/color";
import { ItemColor } from "@/domainOLD/valueObjects/ItemColor";
import { ItemName } from "@/domainOLD/valueObjects/ItemName";
import { Tag } from "@/domainOLD/valueObjects/Tag";
import { Tags } from "@/domainOLD/valueObjects/Tags";

export interface DEPRECATEDItemFromAPI {
    color?: Color;
    id: number;
    images: string[];
    name: string;
    space: {
        id: number;
        name: string;
    };
    tags: [{ id: number; name: string }];
    user: {
        id: number;
        name: string;
        googleId: string;
    };
    isOutOfSpace: boolean;
}


export interface ItemFromAPI {
    id: number;
    name: string;
    tags: string[];
    spaceId: number
}


export const mapItemFromAPIToItem = (apiItem: ItemFromAPI): { id: string, name: string, spaceId: number, tags: string[] } => {
    return {
        id: apiItem.id.toString(),
        name: apiItem.name,
        spaceId: apiItem.spaceId,
        tags: apiItem.tags
    }
}


export const DEPRECATEDmapItemFromAPIToItem = (apiItem: DEPRECATEDItemFromAPI): Item => {
    try {
        return new Item({
            id: apiItem.id,
            name: new ItemName(apiItem.name),
            space: new Space(apiItem.space.id, apiItem.space.name),
            spaceId: apiItem.space.id,
            isOutOfSpace: apiItem.isOutOfSpace,
            images: apiItem.images?.map((url) => new File([], url)),
            newTags: (() => {
                const tagObjs = apiItem.tags.map((tag) => {
                    const result = Tag.create(tag.id, tag.name);
                    if (!result.success) {
                        throw new Error(result.error as string);
                    }
                    return result.value;
                });
                // Assuming Tags has a static create method that takes Tag[]
                const tagsResult = Tags.create(tagObjs);
                if (!tagsResult.success) {
                    throw new Error(tagsResult.error as string);
                }
                return tagsResult.value;
            })(),
            tags: apiItem.tags.map((tag) => tag.name),
            color: apiItem.color?.name,
            newColor: apiItem.color ? new ItemColor(apiItem.color?.id ?? 0, apiItem.color?.name ?? "") : undefined
        });
    } catch (error) {
        console.error("Error mapping ItemFromAPI to Item:", error);
        throw new Error("Failed to map ItemFromAPI to Item");
    }
};