import axios from "axios";

const BASE_URL = "http://192.168.1.116:3000";

const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 10000, // 10s timeout
});

export default apiClient;
