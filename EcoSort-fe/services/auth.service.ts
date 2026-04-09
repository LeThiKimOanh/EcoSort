import api from "../constants/api";

export const registerAPI = (data: {
  full_name: string;
  email: string;
  phone: string;
  password: string;
}) => {
  return api.post("/auth/register", data);
};

export const loginAPI = (data: { email: string; password: string }) => {
  return api.post("/auth/login", data);
};
