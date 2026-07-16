import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

// Resolve the API base URL. On Render, VITE_API_HOST is auto-wired from the
// backend service; locally it falls back to the Django dev server.
const API_HOST = import.meta.env.VITE_API_HOST;
const BASE_URL =
  import.meta.env.VITE_API_URL ??
  (API_HOST ? `https://${API_HOST}/api` : "http://127.0.0.1:8000/api");

export const api = axios.create({ baseURL: BASE_URL });

const ACCESS_KEY = "shopapi_access";
const REFRESH_KEY = "shopapi_refresh";

export const tokenStore = {
  get access() {
    return localStorage.getItem(ACCESS_KEY);
  },
  get refresh() {
    return localStorage.getItem(REFRESH_KEY);
  },
  set(access: string, refresh?: string) {
    localStorage.setItem(ACCESS_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

// Attach the access token to every request.
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStore.access;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On a 401, try one silent refresh, then retry the original request.
let refreshing: Promise<string> | null = null;

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };
    if (
      error.response?.status === 401 &&
      !original._retry &&
      tokenStore.refresh &&
      !original.url?.includes("/auth/")
    ) {
      original._retry = true;
      try {
        refreshing =
          refreshing ??
          axios
            .post(`${BASE_URL}/auth/refresh/`, { refresh: tokenStore.refresh })
            .then((r) => {
              const access = r.data.access as string;
              tokenStore.set(access, r.data.refresh);
              return access;
            });
        const access = await refreshing;
        refreshing = null;
        original.headers.Authorization = `Bearer ${access}`;
        return api(original);
      } catch {
        refreshing = null;
        tokenStore.clear();
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);
