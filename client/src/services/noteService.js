import api from './api';

/**
 * NoteNest REST API service layer.
 * Keeps all HTTP endpoint paths in one place so UI components stay clean.
 */
export const noteService = {
  // List notes with backend search, filtering, and pagination
  async getNotes(params = {}) {
    const { data } = await api.get('/notes', { params });
    return data; // { success, data: Note[], meta: { total, page, limit, totalPages, ... } }
  },

  // Unique tags used across active notes
  async getActiveTags() {
    const { data } = await api.get('/notes/tags');
    return data.data;
  },

  // Single note by ObjectId
  async getNoteById(id) {
    const { data } = await api.get(`/notes/${id}`);
    return data.data;
  },

  // Create a new note
  async createNote(payload) {
    const { data } = await api.post('/notes', payload);
    return data;
  },

  // Update editable fields of an existing note
  async updateNote(id, payload) {
    const { data } = await api.put(`/notes/${id}`, payload);
    return data;
  },

  // Soft-delete (move to Trash)
  async softDeleteNote(id) {
    const { data } = await api.delete(`/notes/${id}`);
    return data;
  },

  // Pin / unpin an active note
  async togglePin(id) {
    const { data } = await api.patch(`/notes/${id}/pin`);
    return data;
  },

  // Favourite / unfavourite a non-trashed note
  async toggleFavorite(id) {
    const { data } = await api.patch(`/notes/${id}/favorite`);
    return data;
  },

  // Archive an active note
  async archiveNote(id) {
    const { data } = await api.patch(`/notes/${id}/archive`);
    return data;
  },

  // Restore an archived note back to Active
  async restoreFromArchive(id) {
    const { data } = await api.patch(`/notes/${id}/restore`);
    return data;
  },

  // Restore a trashed note back to Active
  async restoreFromTrash(id) {
    const { data } = await api.patch(`/notes/${id}/trash/restore`);
    return data;
  },

  // Permanently delete a trashed note
  async permanentDeleteNote(id) {
    const { data } = await api.delete(`/notes/${id}/permanent`);
    return data;
  },

  // Dashboard counts & category breakdown via MongoDB aggregation
  async getDashboardStats() {
    const { data } = await api.get('/dashboard/stats');
    return data.data; // { counts, byCategory }
  },

  // Recently updated active notes
  async getRecentNotes(limit = 5) {
    const { data } = await api.get('/dashboard/recent', { params: { limit } });
    return data.data;
  },
};
