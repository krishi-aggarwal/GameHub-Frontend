import api from './api';

export async function getAdminStats() {
  const response = await api.get('/admin/stats');
  return response.data.data;
}
export async function getAdminUsers() {
  const response = await api.get('/admin/users');
  return response.data.data;
}
export async function setAdminUserSuspended(userId, suspended) {
  const response = await api.post(`/admin/users/${userId}/suspend?suspended=${suspended}`);
  return response.data.data;
}
export async function getAdminRooms() {
  const response = await api.get('/admin/rooms');
  return response.data.data;
}
export async function terminateAdminRoom(roomCode) {
  const response = await api.post(`/admin/rooms/${roomCode}/terminate`);
  return response.data.data;
}
