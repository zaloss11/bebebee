// utils/api.ts
import axios from 'axios';

const API_BASE = '/api';

export const api = {
  createGame: async (mode: string, difficulty: string) => {
    const { data } = await axios.post(`${API_BASE}/games`, { mode, difficulty });
    return data;
  },

  getGame: async (gameId: string) => {
    const { data } = await axios.get(`${API_BASE}/games/${gameId}`);
    return data;
  },

  makeMove: async (gameId: string, fromRow: number, fromCol: number, toRow: number, toCol: number) => {
    const { data } = await axios.post(`${API_BASE}/games/${gameId}/move`, { fromRow, fromCol, toRow, toCol });
    return data;
  },

  getLegalMoves: async (gameId: string, row: number, col: number) => {
    const { data } = await axios.get(`${API_BASE}/games/${gameId}/moves/${row}/${col}`);
    return data.moves;
  },

  getAiMove: async (gameId: string, difficulty: string) => {
    const { data } = await axios.post(`${API_BASE}/games/${gameId}/ai-move`, { difficulty });
    return data;
  },

  getPower: async (gameId: string) => {
    const { data } = await axios.get(`${API_BASE}/games/${gameId}/power`);
    return data;
  },

  // Admin
  adminLogin: async (password: string) => {
    const { data } = await axios.post(`${API_BASE}/admin/login`, { password });
    return data;
  },

  adminGetStats: async (password: string) => {
    const { data } = await axios.get(`${API_BASE}/admin/stats`, { headers: { password } });
    return data;
  },

  adminSetConfig: async (password: string, key: string, value: string) => {
    const { data } = await axios.post(`${API_BASE}/admin/config`, { key, value }, { headers: { password } });
    return data;
  },

  adminModifyPiece: async (password: string, gameId: string, row: number, col: number, changes: any) => {
    const { data } = await axios.post(`${API_BASE}/admin/games/${gameId}/piece`, { row, col, ...changes }, { headers: { password } });
    return data;
  },

  adminSpawnPiece: async (password: string, gameId: string, row: number, col: number, type: string, color: string) => {
    const { data } = await axios.post(`${API_BASE}/admin/games/${gameId}/spawn`, { row, col, type, color }, { headers: { password } });
    return data;
  },

  adminTriggerEvent: async (password: string, gameId: string) => {
    const { data } = await axios.post(`${API_BASE}/admin/games/${gameId}/event`, {}, { headers: { password } });
    return data;
  },

  adminSimulate: async (password: string, difficulty: string, maxMoves: number) => {
    const { data } = await axios.post(`${API_BASE}/admin/simulate`, { difficulty, maxMoves }, { headers: { password } });
    return data;
  },

  adminGetGames: async (password: string) => {
    const { data } = await axios.get(`${API_BASE}/admin/games`, { headers: { password } });
    return data;
  }
};
