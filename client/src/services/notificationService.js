import api from './api';

export const notificationService = {
  async getAll(params = {}) {
    const res = await api.get('/notifications', { params });
    return res.data;
  },

  async markRead(id) {
    const res = await api.patch(`/notifications/${id}/read`);
    return res.data;
  },

  async markAllRead() {
    const res = await api.patch('/notifications/read-all');
    return res.data;
  },

  async delete(id) {
    const res = await api.delete(`/notifications/${id}`);
    return res.data;
  },

  async clearAll() {
    const res = await api.delete('/notifications/clear-all');
    return res.data;
  },
};

export default notificationService;
