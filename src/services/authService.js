import api from "./api";

export const authService = {
  register: async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    if (data.token) localStorage.setItem("token", data.token);
    return data;
  },

  login: async (payload) => {
    const { data } = await api.post("/auth/login", payload);
    if (data.token) localStorage.setItem("token", data.token);
    return data;
  },

  logout: async () => {
    localStorage.removeItem("token");
    await api.post("/auth/logout");
  },

  me: async () => {
    const { data } = await api.get("/auth/me");
    return data;
  },

  updateProfile: async (payload) => {
    const { data } = await api.put("/auth/profile", payload);
    return data;
  },

  changePassword: async (payload) => {
    const { data } = await api.put("/auth/password", payload);
    return data;
  },
};
