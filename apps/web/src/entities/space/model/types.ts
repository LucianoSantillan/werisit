export interface Space {
    id: number;
    name: string;
    parentSpaceId?: number; // Reference to parent space (null if top-level space)
}

export interface CreateSpaceParams {
    name: string;
}

export interface UpdateSpaceParams {
    id: number;
    name: string;
}

export interface GetSpacesParams {
    page?: number;
    filterText?: string;
}