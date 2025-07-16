import {CreateItemDTO} from "@/shared/dtos/public/input/items";
import axios from "axios";

export const createItem = async (item: CreateItemDTO) => {

  return axios.post(`/api/items`, item, {
    headers: {
      "Content-Type": "application/json",
    },
  });
};