export interface OutboxItem {
  id?: number;
  method: "POST" | "PATCH" | "DELETE";
  path: string;
  body?: unknown;
  createdAt: string;
  erro?: string;
}

const DB_NAME = "labpulse-offline-db";
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("cache")) {
        db.createObjectStore("cache", { keyPath: "path" });
      }
      if (!db.objectStoreNames.contains("outbox")) {
        db.createObjectStore("outbox", { keyPath: "id", autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function salvarCache(path: string, data: unknown): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("cache", "readwrite");
    tx.objectStore("cache").put({ path, data, updatedAt: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function lerCache<T>(path: string): Promise<T | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("cache", "readonly");
    const req = tx.objectStore("cache").get(path);
    req.onsuccess = () => resolve(req.result ? (req.result.data as T) : null);
    req.onerror = () => reject(req.error);
  });
}

export async function enfileirarOperacao(item: Omit<OutboxItem, "id" | "createdAt">): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("outbox", "readwrite");
    tx.objectStore("outbox").add({ ...item, createdAt: new Date().toISOString() });
    tx.oncomplete = () => {
      window.dispatchEvent(new Event("labpulse:outbox-changed"));
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function listarFila(): Promise<OutboxItem[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("outbox", "readonly");
    const req = tx.objectStore("outbox").getAll();
    req.onsuccess = () => resolve(req.result as OutboxItem[]);
    req.onerror = () => reject(req.error);
  });
}

export async function removerDaFila(id: number): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("outbox", "readwrite");
    tx.objectStore("outbox").delete(id);
    tx.oncomplete = () => {
      window.dispatchEvent(new Event("labpulse:outbox-changed"));
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function marcarErroNaFila(item: OutboxItem, erro: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("outbox", "readwrite");
    tx.objectStore("outbox").put({ ...item, erro });
    tx.oncomplete = () => {
      window.dispatchEvent(new Event("labpulse:outbox-changed"));
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}
