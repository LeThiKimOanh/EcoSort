import axios from "axios";

const api = axios.create({
  baseURL: "http://172.26.18.179:5000/api", //cmd ipconfig
  headers: {
    "Content-Type": "application/json",
  },
});

export default api;
