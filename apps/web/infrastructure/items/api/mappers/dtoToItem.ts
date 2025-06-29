import { Item } from "@/domainOLD/aggregates/Item";
import { Result } from "@/shared/Result";
import { CreateItemDTO } from "application/dtos/CreateItemDTO";

export const dtoToItem = (dto: CreateItemDTO): Result<Item> => {
  const space = { id: dto.space.id, name: dto.space.name };
  console.log("Converting DTO to Item:", dto);
  const result = Item.create({
    name: dto.name,
    images: dto.images,
    space,
    spaceId: dto.space.id,
    tags: dto.tags,
    color: dto.color,
    isOutOfSpace: false,
    newTags: dto.tags
  });

  if (result.error) {
    console.error("Error creating item:", result.error);
    return Result.fail(result.error);
  }

  return Result.ok(result.value);
};