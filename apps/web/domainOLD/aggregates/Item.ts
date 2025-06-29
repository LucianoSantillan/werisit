
import { Space } from "@/domainOLD/aggregates/Space";
import { ItemColor } from "@/domainOLD/valueObjects/ItemColor";
import { ItemName } from "@/domainOLD/valueObjects/ItemName";
import { Result } from "@/shared/Result";


import { Tags } from "../valueObjects/Tags";

export class Item {
  constructor({
    id,
    name,
    space,
    spaceId,
    isOutOfSpace,
    images,
    newTags,
    tags,
    color,
    newColor,
  }: {
    id: number;
    name: ItemName;
    space: Space;
    spaceId: number;
    isOutOfSpace: boolean;
    images?: File[];
    newTags: Tags;
    tags?: string[];
    color?: string;
    newColor?: ItemColor;
  }) {
    this.id = id;
    this.name = name;
    this.space = space;
    this.spaceId = spaceId;
    this.isOutOfSpace = isOutOfSpace;
    this.images = images;
    this.newTags = newTags;
    this.tags = tags;
    this.color = color;
    this.newColor = newColor;
  }

  public readonly id: number;
  public readonly name: ItemName;
  public readonly space: Space;
  public readonly spaceId: number;
  public readonly isOutOfSpace: boolean;
  public readonly images?: File[];
  public readonly newTags?: Tags;
  public readonly tags?: string[];
  public readonly color?: string;
  public readonly newColor?: ItemColor;

  hasImages(): boolean {
    return !!(this.images && this.images.length > 0);
  }

  static create(params: {
    id?: number;
    name: string;
    images?: File[];
    newTags: Tags;
    space: Space;
    spaceId: number;
    isOutOfSpace: boolean;
    tags: Tags;
    color?: string;
  }): Result<Item> {
    try {
      if (!params.name.trim()) {
        return Result.fail("Name is required.");
      }
      if (!params.spaceId) {
        return Result.fail("Space ID is required.");
      }

      const item = new Item({
        id: params.id ?? 0,
        name: new ItemName(params.name),
        space: params.space,
        spaceId: params.spaceId,
        isOutOfSpace: params.isOutOfSpace,
        images: params.images ?? [],
        newTags: params.newTags,
        tags: params.tags.value,
        color: params.color,
      });

      return Result.ok(item);
    } catch (error) {
      return Result.fail(error instanceof Error ? error.message : String(error));
    }
  }
}