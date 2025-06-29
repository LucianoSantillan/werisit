import { Tags } from "@/domainOLD/valueObjects/Tags";

export interface CreateItemDTO {
  name: string;
  images?: File[];
  space: {
    id: number;
    name: string;
  };
  spaceId: number;
  tags: Tags;
  color?: string;
}