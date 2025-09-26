export interface Pagination<Content> {
    page: number;
    totalPages: number;
    data: Content;
}
