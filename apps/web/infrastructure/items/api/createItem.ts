import axios from "axios";


export const createItem = async ({name}:{name:string}) => {


  return axios.post(`/api/createItem`, {name}, {
    headers: {
      "Content-Type": "application/json",
    },
  });
};