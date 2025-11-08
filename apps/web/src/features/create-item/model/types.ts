export interface CreateItemDTO {
    name: string;
    description?: string;
    imageUrl?: string;
    quantity?: number;
}

export interface CreateItemForm {
    name: string;
    description: string;
    imageUrl: string;
    quantity: number;
}