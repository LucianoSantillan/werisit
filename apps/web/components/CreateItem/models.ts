import { Tags } from "@/domainOLD/valueObjects/Tags";

export interface CreateItemForm {
    name: string;
    tags: Tags;
    color: string;
    images: { file: File; url: string }[];
    spaceId: number | undefined;
    newTag: string;
    metadata: string;
}