import {
  enfileirarOperacao,
  lerCache,
  listarFila,
  marcarErroNaFila,
  removerDaFila,
  salvarCache,
} from "./offline/offlineStore";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export class ApiError extends Error {
  constructor(public status: number, public messages: string[]) {
    super(messages.join(" "));
  }
}

let token: string | null = null;
let aoExpirar: (() => void) | null = null;

export const setToken = (t: string | null) => { token = t; };
export const setAoExpirar = (fn: (() => void) | null) => { aoExpirar = fn; };

function isErroDeRede(err: unknown): boolean {
  return !navigator.onLine || err instanceof TypeError;
}

async function rawFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
      ...init?.headers,
    },
  });

  if (!res.ok) {
    let messages = ["Erro inesperado no servidor."];
    if (res.status >= 500) {
      messages = ["O servidor não conseguiu concluir a operação. Verifique se há dados duplicados (como e-mail ou código) ou vinculados a outros registros."];
    } else {
      try {
        const body = await res.json();
        if (body.message) messages = Array.isArray(body.message) ? body.message : [body.message];
      } catch { /* mantém a mensagem padrão */ }
    }
    if (res.status === 401 && token) aoExpirar?.();
    throw new ApiError(res.status, messages);
  }
  return res.json() as Promise<T>;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const method = (init?.method ?? "GET").toUpperCase();
  const podeEnfileirar = !path.startsWith("/auth") && (method === "POST" || method === "PATCH" || method === "DELETE");

  try {
    const data = await rawFetch<T>(path, init);
    if (method === "GET") {
      await salvarCache(path, data).catch(() => {});
    }
    return data;
  } catch (err) {
    if (err instanceof ApiError) throw err;

    if (isErroDeRede(err)) {
      if (method === "GET") {
        const cached = await lerCache<T>(path).catch(() => null);
        if (cached !== null) return cached;
      }

      if (podeEnfileirar) {
        const parsedBody = init?.body ? JSON.parse(String(init.body)) : undefined;
        await enfileirarOperacao({
          method: method as "POST" | "PATCH" | "DELETE",
          path,
          body: parsedBody,
        });
        return { ...(parsedBody ?? {}), id: Date.now(), _offlinePendente: true } as T;
      }
    }

    throw new ApiError(0, ["Não foi possível conectar à API. Verifique sua conexão com a internet."]);
  }
}

export async function sincronizarFila(): Promise<{ enviados: number; falhas: number }> {
  if (!navigator.onLine) return { enviados: 0, falhas: 0 };

  const itens = await listarFila();
  let enviados = 0;
  let falhas = 0;

  for (const item of itens) {
    if (!item.id) continue;
    try {
      await rawFetch(item.path, {
        method: item.method,
        body: item.body !== undefined ? JSON.stringify(item.body) : undefined,
      });
      await removerDaFila(item.id);
      enviados++;
    } catch (err) {
      if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
        await marcarErroNaFila(item, err.messages.join(" "));
        falhas++;
      } else {
        // Falha de rede ou 500: interrompe o loop e tenta novamente depois
        break;
      }
    }
  }

  return { enviados, falhas };
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body) }),
  list: <T>(path: string) => request<T[]>(path),
  create: (path: string, body: unknown) =>
    request(path, { method: "POST", body: JSON.stringify(body) }),
  update: (path: string, id: number, body: unknown) =>
    request(`${path}/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  remove: (path: string, id: number) => request(`${path}/${id}`, { method: "DELETE" }),
};
