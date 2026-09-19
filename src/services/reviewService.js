import api from "./api";

export const reviewService = {
  listByHospital: async (hospitalId) => {
    const { data } = await api.get(`/reviews/hospital/${hospitalId}`);
    return data;
  },

  create: async (hospitalId, payload) => {
    const { data } = await api.post(`/reviews/hospital/${hospitalId}`, payload);
    return data;
  },

  mine: async () => {
    const { data } = await api.get("/reviews/mine");
    return data;
  },

  update: async (id, payload) => {
    const { data } = await api.put(`/reviews/${id}`, payload);
    return data;
  },

  remove: async (id) => {
    const { data } = await api.delete(`/reviews/${id}`);
    return data;
  },
};
