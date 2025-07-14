import axios from "axios";

export const createItem = async ({name}:{name:string}) => {

  return axios.post(`/api/items`, {name}, {
    headers: {
      "Content-Type": "application/json",
    },
  });
};