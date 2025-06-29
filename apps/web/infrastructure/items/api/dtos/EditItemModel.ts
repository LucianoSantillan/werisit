export interface EditItemParams {
    id: string;
    name: string;
    newImages: File[];
    imagesToDeleteIds: number[];
    spaceId: number;
    color?: string; // Optional color field
    tags?: string[]; // Optional tags field
    isOutOfSpace: boolean; // Optional field to indicate "Out of Space" status
}