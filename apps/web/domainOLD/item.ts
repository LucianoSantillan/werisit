import { Space } from "./box";
import { Color } from "./color";
import { Image } from "./image";

export interface Item {
  id: number;
  name: string;
  images: Image[];
  boxId: string;
  space?: Space;
  color?: Color;
}
