import { Image } from "./image";

export interface Space {
    id: number;
    name: string;
    wrapperSpace?: Space;
    boxes?: Space[];
    images: Image[];
}