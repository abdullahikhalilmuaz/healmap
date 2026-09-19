import api from "./api";

export const hospitalService = {
  list: async (params = {}) => {
    const { data } = await api.get("/hospitals", { params });
    return data;
  },

  nearby: async ({ lat, lng, radius = 10000, type, emergency, limit = 20 }) => {
    const { data } = await api.get("/hospitals/nearby", {
      params: { lat, lng, radius, type, emergency, limit },
    });
    return data;
  },

  getBySlug: async (slug) => {
    const { data } = await api.get(`/hospitals/${slug}`);
    return data;
  },

  getById: async (id) => {
    const { data } = await api.get(`/hospitals/id/${id}`);
    return data;
  },

  create: async (payload) => {
    const { data } = await api.post("/hospitals", payload);
    return data;
  },

  update: async (id, payload) => {
    const { data } = await api.put(`/hospitals/${id}`, payload);
    return data;
  },

  remove: async (id) => {
    const { data } = await api.delete(`/hospitals/${id}`);
    return data;
  },

  verify: async (id, verified) => {
    const { data } = await api.put(`/hospitals/${id}/verify`, { verified });
    return data;
  },
};
