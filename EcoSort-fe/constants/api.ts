import axios from "axios";

import { getToken } from "@/utils/storage";

const api = axios.create({
  baseURL: "http://192.168.1.9:3000/api", //cmd ipconfig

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
