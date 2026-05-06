import api from "../constants/api";

export const getWasteCategoriesAPI = () => {
  return api.get("/waste/categories");
};

export const getRecyclableWasteAPI = () => {
  return api.get("/waste/recyclable");
};
