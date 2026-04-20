import api from "../constants/api";
import { getToken } from "../utils/storage";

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

export const getProfileAPI = async () => {
  const token = await getToken();
  console.log('Token:', token);
  if (!token) {
    throw new Error('No token found');
  }
  return api.get("/auth/profile", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};
