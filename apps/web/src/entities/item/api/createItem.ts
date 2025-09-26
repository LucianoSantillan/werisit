import {CreateItemDTO} from "@/shared/dtos/public/input/item";

import apiClient from "@/shared/api/client";

export const createItem = async (item: CreateItemDTO) => {

  return apiClient.post(`/api/items`, item, {
    headers: {
      "Content-Type": "application/json",
    },
  });
};