import axios from "axios";

import { ItemMatchDTO } from "@/infrastructure/items/api/dtos/ItemMatchDTO";

interface FindItemByCoincidenceParams {
  title: string;
  tags: string[];
}

export const findItemByCoincidence = async (
  params: FindItemByCoincidenceParams
): Promise<ItemMatchDTO[]> => {
  try {
    const response = await axios.post(`/api/matchItems`, params, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    return response.data as ItemMatchDTO[];
  } catch (error) {
    console.error("Error finding items by coincidence:", error);
    throw error;
  }
};