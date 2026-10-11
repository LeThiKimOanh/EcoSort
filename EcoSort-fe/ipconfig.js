import axios from "axios";

// Thay 192.168.1.X bằng đúng địa chỉ IPv4
// Thay 3000 bằng cổng (port) mà server Node.js của bạn đang chạy
const BASE_URL = "http://192.168.1.14:3000";

const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 10000, // 10s timeout
});

export default apiClient;
