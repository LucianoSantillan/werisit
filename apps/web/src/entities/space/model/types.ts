export interface Space {
    id: string;
    name: string;
    parentSpaceId?: string; // Reference to parent space (null if top-level space)
}

export interface CreateSpaceParams {
    name: string;
}

export interface UpdateSpaceParams {
    id: string;
    name: string;
}

export interface GetSpacesParams {
    page?: number;
    filterText?: string;
}