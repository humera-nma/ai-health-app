import axios from "axios";
import { storage } from "../utils/storage";

const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000/api";

const api = axios.create({ baseURL: BASE_URL });

// ---- In-memory token, bootstrapped from storage
let accessToken: string | null = null;
let refreshToken: string | null = null;

export const auth = {
  async setTokens(access: string, refresh?: string | null) {
    accessToken = access;
    if (refresh !== undefined) refreshToken = refresh ?? null;
    await storage.setItem("accessToken", access);
    if (refresh !== undefined && refresh !== null) {
      await storage.setItem("refreshToken", refresh);
    }
  },
  async clear() {
    accessToken = null;
    refreshToken = null;
    await storage.removeItem("accessToken");
    await storage.removeItem("refreshToken");
  },
  getAccess() { return accessToken; },
  getRefresh() { return refreshToken; },
  // call this once on app start
  async bootstrap() {
    accessToken = (await storage.getItem("accessToken")) || null;
    refreshToken = (await storage.getItem("refreshToken")) || null;
  }
};

// attach access token
api.interceptors.request.use((config) => {
  const t = auth.getAccess();
  if (t) (config.headers ||= {}).Authorization = `Bearer ${t}`;
  return config;
});

// refresh on 401 once
let refreshing: Promise<string | null> | null = null;
api.interceptors.response.use(undefined, async (error) => {
  const { response, config } = error || {};
  if (response?.status === 401 && !config.__retry) {
    config.__retry = true;
    refreshing ||= (async () => {
      const rt = auth.getRefresh();
      if (!rt) return null;
      try {
        const { data } = await axios.post(`${BASE_URL}/auth/jwt/refresh`, { refresh: rt });
        await auth.setTokens(data.access); // keep same refresh
        return data.access as string;
      } catch {
        await auth.clear();
        return null;
      }
    })();
    const newAccess = await refreshing.finally(() => (refreshing = null));
    if (newAccess) {
      (config.headers ||= {}).Authorization = `Bearer ${newAccess}`;
      return api(config);
    }
  }
  throw error;
});

export default api;
