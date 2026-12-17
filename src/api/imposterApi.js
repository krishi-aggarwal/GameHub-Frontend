import api from './api';

const base = (roomCode) => `/imposter/rooms/${roomCode}`;

export async function startImposter(roomCode, settings = {}) {
  const response = await api.post(`${base(roomCode)}/start`, settings);
  return response.data.data;
}
export async function getImposterActiveSession(roomCode) {
  const response = await api.get(`${base(roomCode)}/active-session`);
  return response.data.data;
}
export async function getImposterState(roomCode) {
  const response = await api.get(`${base(roomCode)}/state`);
  return response.data.data;
}
export async function beginImposterClues(roomCode) {
  const response = await api.post(`${base(roomCode)}/begin-clues`);
  return response.data.data;
}
export async function submitImposterClue(roomCode, text) {
  const response = await api.post(`${base(roomCode)}/clue`, { text });
  return response.data.data;
}
export async function startImposterVoting(roomCode) {
  const response = await api.post(`${base(roomCode)}/discussion/start-voting`);
  return response.data.data;
}
export async function submitImposterVote(roomCode, targetUserId) {
  const response = await api.post(`${base(roomCode)}/vote`, { targetUserId });
  return response.data.data;
}
export async function sendImposterChat(roomCode, text) {
  const response = await api.post(`${base(roomCode)}/chat`, { text });
  return response.data.data;
}
export async function replayImposter(roomCode) {
  const response = await api.post(`${base(roomCode)}/replay`);
  return response.data.data;
}
