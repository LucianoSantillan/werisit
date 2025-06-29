export interface TagDTO {
  id: number;
  name: string;
}

export interface ItemMatchDTO {
  id: number;
  name: string;
  isOutOfSpace: boolean;
  tags: TagDTO[];
  thumbnail?: string; // Optional property for thumbnail URL
}