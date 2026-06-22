import axios from "axios";

const api = axios.create({
  baseURL: "https://192.168.13.127:3443/api",
  timeout: 300000 // 5 menit
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
