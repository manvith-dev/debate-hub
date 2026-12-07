import axios from "axios";
import type { User } from "../types/debate";
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  timeout: 15000,
});
let token: string | null = null;
let refreshPromise: Promise<Session> | null = null;
let onSession: (s: Session | null) => void = () => {};
export interface Session {
  user: User;
  accessToken: string;
}
export function bindSession(fn: (s: Session | null) => void) {
  onSession = fn;
  return () => {
    onSession = () => {};
  };
}
export function setSession(s: Session | null) {
  token = s?.accessToken ?? null;
  onSession(s);
}
export function refresh() {
  if (!refreshPromise)
    refreshPromise = api
      .post<{ data: Session }>("/auth/refresh")
      .then((r) => {
        setSession(r.data.data);
        return r.data.data;
      })
      .catch((e) => {
        if (axios.isAxiosError(e) && e.response?.status === 401)
          setSession(null);
        throw e;
      })
      .finally(() => {
        refreshPromise = null;
      });
  return refreshPromise;
}
api.interceptors.request.use((config) => {
  if (token && !config.url?.startsWith("/auth/refresh"))
    config.headers.set("Authorization", `Bearer ${token}`);
  return config;
});
api.interceptors.response.use(
  (r) => r,
  async (e) => {
    const cfg = e.config;
    if (
      e.response?.status !== 401 ||
      !cfg ||
      cfg._retry ||
      cfg.url?.startsWith("/auth/")
    )
      throw e;
    cfg._retry = true;
    if (!token) throw e;
    const previous = cfg.headers?.get?.("Authorization");
    if (previous === `Bearer ${token}` || !previous) await refresh();
    return api(cfg);
  },
);
export async function get<T>(path: string, params?: object): Promise<T> {
  return (await api.get<{ data: T }>(path, { params })).data.data;
}
export async function send<T = unknown>(
  method: "post" | "patch" | "delete",
  path: string,
  body?: unknown,
): Promise<T> {
  return (await api.request<{ data: T }>({ method, url: path, data: body }))
    .data.data;
}
export function errorText(e: unknown) {
  if (axios.isAxiosError(e)) {
    const data = e.response?.data;
    return [
      data?.message ||
        (e.response
          ? `Request failed (${e.response.status})`
          : "Server unavailable. Check that your backend is running."),
      ...(Array.isArray(data?.errors)
        ? data.errors.map(
            (x: { field: string; message: string }) =>
              `${x.field}: ${x.message}`,
          )
        : []),
    ].join(" · ");
  }
  return e instanceof Error ? e.message : "Something went wrong";
}
