import api from "./api";

export const favoriteService = {
  list: async () => {
    const { data } = await api.get("/favorites");
    return data;
  },

  toggle: async (hospitalId) => {
    const { data } = await api.post(`/favorites/${hospitalId}`);
    return data;
  },
};
