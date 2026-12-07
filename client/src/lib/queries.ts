import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import { get } from "./api";
export function useData<T>(
  key: readonly unknown[],
  path: string,
  params?: object,
  enabled = true,
  poll?: number,
) {
  return useQuery({
    queryKey: key,
    queryFn: () => get<T>(path, params),
    enabled,
    refetchInterval: poll,
    retry: false,
  });
}
const socket = io(import.meta.env.VITE_SOCKET_URL, { autoConnect: false });
export function useRealtime(id?: string) {
  const qc = useQueryClient();
  useEffect(() => {
    const invalidate = () => {
      void qc.invalidateQueries();
    };
    const connect = () => {
      if (id) socket.emit("debate:join", id, () => {});
      invalidate();
    };
    const changed = (event: { debateId: string }) => {
      if (!id || event.debateId === id) invalidate();
    };
    socket.on("connect", connect);
    socket.on("debate:changed", changed);
    socket.on("reputation:changed", invalidate);
    if (socket.connected) connect();
    else socket.connect();
    return () => {
      if (id) socket.emit("debate:leave", id);
      socket.off("connect", connect);
      socket.off("debate:changed", changed);
      socket.off("reputation:changed", invalidate);
      socket.disconnect();
    };
  }, [id, qc]);
}
