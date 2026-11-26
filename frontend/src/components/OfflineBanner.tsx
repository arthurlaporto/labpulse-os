import { useEffect, useState } from "react";
import { listarFila, OutboxItem } from "../offline/offlineStore";
import { sincronizarFila } from "../api";

export function OfflineBanner() {
  const [online, setOnline] = useState(navigator.onLine);
  const [fila, setFila] = useState<OutboxItem[]>([]);
  const [sincronizando, setSincronizando] = useState(false);

  const atualizarFila = async () => {
    const itens = await listarFila().catch(() => []);
    setFila(itens);
  };

  const executarSincronizacao = async () => {
    if (!navigator.onLine || sincronizando) return;
    setSincronizando(true);
    try {
      await sincronizarFila();
    } finally {
      setSincronizando(false);
      await atualizarFila();
    }
  };

  useEffect(() => {
    atualizarFila();

    const onOnline = () => {
      setOnline(true);
      executarSincronizacao();
    };
    const onOffline = () => setOnline(false);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("labpulse:outbox-changed", atualizarFila);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("labpulse:outbox-changed", atualizarFila);
    };
  }, []);

  if (online && fila.length === 0) return null;

  const comErro = fila.filter((i) => i.erro);

  return (
    <div
      className={`w-full px-4 py-2 text-sm font-medium flex flex-wrap items-center justify-between gap-2 ${
        !online
          ? "bg-amber-600 text-white"
          : comErro.length > 0
            ? "bg-red-600 text-white"
            : "bg-blue-600 text-white"
      }`}
    >
      <span>
        {!online && (
          <>
            Modo Offline ativo — alterações serão salvas no dispositivo
            {fila.length > 0 ? ` (${fila.length} pendente(s))` : ""}.
          </>
        )}
        {online && fila.length > 0 && (
          <>
            {sincronizando
              ? "Sincronizando registros pendentes..."
              : `${fila.length} registro(s) aguardando sincronização.`}
            {comErro.length > 0 && ` (${comErro.length} com erro de validação: ${comErro[0].erro})`}
          </>
        )}
      </span>

      {online && fila.length > 0 && (
        <button
          type="button"
          onClick={executarSincronizacao}
          disabled={sincronizando}
          className="px-3 py-1 rounded bg-white/20 hover:bg-white/30 text-white text-xs font-semibold disabled:opacity-50"
        >
          {sincronizando ? "Enviando..." : "Sincronizar agora"}
        </button>
      )}
    </div>
  );
}
