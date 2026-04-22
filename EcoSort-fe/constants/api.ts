import axios from "axios";

import { getToken } from "@/utils/storage";

const baseURL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://192.168.1.1:5000/api";

const api = axios.create({
  baseURL: "http://172.26.18.179:5000/api", //cmd ipconfig

  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const data = config.data as unknown;
  if (
    data &&
    typeof data === "object" &&
    typeof (data as FormData).append === "function"
  ) {
    delete config.headers["Content-Type"];
  }
  return config;
});

export default api;

export const getApiBaseUrl = () => baseURL;
