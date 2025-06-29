import axios from "axios";

// import { CreateItemService } from "@/application/services/CreateItemService";
import { mapItemToFormData } from "@/infrastructure/items/api/mappers/itemFormDataMapper";
import { CreateItemDTO } from "application/dtos/CreateItemDTO";

import { dtoToItem } from "./mappers/dtoToItem";

export const createItem = async (dto: CreateItemDTO) => {
  const item = dtoToItem(dto)

  console.log("Creating item:", item);
  if (item.error) {
    throw new Error(item.error);
  }

  const formData = mapItemToFormData(item.value);

  return axios.post(`/api/createItem`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};