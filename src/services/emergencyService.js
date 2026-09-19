import api from "./api";

export const emergencyService = {
  findNearest: async (payload) => {
    const { data } = await api.post("/emergency/nearest", payload);
    return data;
  },

  mine: async () => {
    const { data } = await api.get("/emergency/mine");
    return data;
  },
};
