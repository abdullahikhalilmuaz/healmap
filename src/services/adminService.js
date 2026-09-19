import api from "./api";

export const adminService = {
  stats: async () => {
    const { data } = await api.get("/admin/stats");
    return data;
  },

  topHospitals: async () => {
    const { data } = await api.get("/admin/top-hospitals");
    return data;
  },

  users: async () => {
    const { data } = await api.get("/admin/users");
    return data;
  },

  blockUser: async (id, blocked) => {
    const { data } = await api.put(`/admin/users/${id}/block`, { blocked });
    return data;
  },

  deleteUser: async (id) => {
    const { data } = await api.delete(`/admin/users/${id}`);
    return data;
  },

  reviews: async (status) => {
    const { data } = await api.get("/admin/reviews", { params: { status } });
    return data;
  },

  moderateReview: async (id, status) => {
    const { data } = await api.put(`/admin/reviews/${id}`, { status });
    return data;
  },

  deleteReview: async (id) => {
    const { data } = await api.delete(`/admin/reviews/${id}`);
    return data;
  },

  emergency: async () => {
    const { data } = await api.get("/admin/emergency");
    return data;
  },
};
