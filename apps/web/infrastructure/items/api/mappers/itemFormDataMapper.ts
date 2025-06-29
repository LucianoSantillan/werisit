import { Item } from "@/domainOLD/aggregates/Item";

export function mapItemToFormData(item: Item): FormData {
  const formData = new FormData();
  formData.append("name", item.name.getValue());
  formData.append("spaceId", item.spaceId.toString());

  item.images?.forEach((image, index) => {
    formData.append(`image${index}`, image);
  });

  if (item.newTags && item.newTags.tags.length > 0) {
    console.warn("No tags provided for item:", item.newTags);
    formData.append("tags", JSON.stringify(item.tags));
  }

  if (item.color) {
    formData.append("color", item.color);
  }

  return formData;
}
