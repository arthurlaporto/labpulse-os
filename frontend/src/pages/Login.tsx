import { useState, type FormEvent } from "react";
import { Zap } from "lucide-react";
import { api, ApiError } from "../api";
import { useAuth } from "../auth";

const input =
  "w-full rounded-md border border-neutral-200 bg-white px-2.5 py-2 text-[13px] outline-none focus:border-brand focus:ring-2 focus:ring-brand/30 dark:border-neutral-700 dark:bg-neutral-950";

export function Login() {
  const { login, aviso } = useAuth();
  const [modo, setModo] = useState<"login" | "cadastro">("login");

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [matriculaCpf, setMatriculaCpf] = useState("");
  const [vinculoInstitucional, setVinculoInstitucional] = useState("");
  const [ehUff, setEhUff] = useState(true);
  const [senha, setSenha] = useState("");

  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const alternarModo = (novoModo: "login" | "cadastro") => {
    setModo(novoModo);
    setErro(null);
    setSucesso(null);
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    setSucesso(null);
    try {
      if (modo === "login") {
        await login(email, senha);
      } else {
        const res = await api.post<{ mensagem: string }>("/auth/cadastro", {
          nome,
          email,
          matriculaCpf,
          vinculoInstitucional,
          ehUff,
          senha,
        });
        setSucesso(res.mensagem);
        setNome("");
        setMatriculaCpf("");
        setVinculoInstitucional("");
        setSenha("");
        setModo("login");
      }
    } catch (err) {
      setErro(err instanceof ApiError ? err.messages[0] : "Erro inesperado.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="grid min-h-full place-items-center px-4 py-8">
      <form onSubmit={enviar} className="flex w-full max-w-sm flex-col gap-3.5">
        <div className="mb-1 flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-md bg-brand text-white">
            <Zap size={18} />
          </span>
          <span className="text-2xl font-extrabold tracking-tight">LabPulse OS</span>
        </div>

        <div className="grid grid-cols-2 rounded-lg border border-neutral-200 bg-neutral-100 p-1 text-[13px] font-semibold dark:border-neutral-800 dark:bg-neutral-900">
          <button
            type="button"
            onClick={() => alternarModo("login")}
            className={`rounded-md py-1.5 transition ${
              modo === "login"
                ? "bg-white text-neutral-900 shadow-xs dark:bg-neutral-800 dark:text-white"
                : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => alternarModo("cadastro")}
            className={`rounded-md py-1.5 transition ${
              modo === "cadastro"
                ? "bg-white text-neutral-900 shadow-xs dark:bg-neutral-800 dark:text-white"
                : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
            }`}
          >
            Solicitar cadastro
          </button>
        </div>

        <p className="text-[14px] text-neutral-600 dark:text-neutral-300">
          {modo === "login"
            ? "Entre com seu e-mail e senha cadastrados."
            : "Crie sua senha própria. O acesso será liberado após aprovação do administrador."}
        </p>

        {modo === "cadastro" && (
          <>
            <div>
              <label htmlFor="nome" className="mb-1 block text-[12px] font-semibold text-neutral-600 dark:text-neutral-300">
                Nome completo
              </label>
              <input
                id="nome"
                type="text"
                required
                className={input}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="matriculaCpf" className="mb-1 block text-[12px] font-semibold text-neutral-600 dark:text-neutral-300">
                Matrícula UFF ou CPF
              </label>
              <input
                id="matriculaCpf"
                type="text"
                required
                className={input}
                value={matriculaCpf}
                onChange={(e) => setMatriculaCpf(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="vinculo" className="mb-1 block text-[12px] font-semibold text-neutral-600 dark:text-neutral-300">
                Vínculo institucional (curso, departamento ou empresa)
              </label>
              <input
                id="vinculo"
                type="text"
                required
                placeholder="Ex.: Engenharia Química - UFF"
                className={input}
                value={vinculoInstitucional}
                onChange={(e) => setVinculoInstitucional(e.target.value)}
              />
            </div>

            <label className="flex items-center gap-2 text-[13px] text-neutral-700 dark:text-neutral-300">
              <input
                type="checkbox"
                checked={ehUff}
                onChange={(e) => setEhUff(e.target.checked)}
                className="size-4 rounded border-neutral-300 text-brand focus:ring-brand"
              />
              Possuo vínculo institucional ativo com a UFF
            </label>
          </>
        )}

        <div>
          <label htmlFor="email" className="mb-1 block text-[12px] font-semibold text-neutral-600 dark:text-neutral-300">
            E-mail
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="username"
            className={input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="senha" className="mb-1 block text-[12px] font-semibold text-neutral-600 dark:text-neutral-300">
            {modo === "login" ? "Senha" : "Crie sua senha (mínimo 8 caracteres)"}
          </label>
          <input
            id="senha"
            type="password"
            required
            minLength={modo === "cadastro" ? 8 : undefined}
            autoComplete={modo === "login" ? "current-password" : "new-password"}
            className={input}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
        </div>

        {sucesso && !erro && (
          <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-[13px] text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
            {sucesso}
          </p>
        )}

        {aviso && !erro && !sucesso && (
          <p role="status" className="rounded-md bg-amber-50 px-3 py-2 text-[13px] text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            {aviso}
          </p>
        )}

        {erro && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-800 dark:bg-red-950 dark:text-red-200">
            {erro}
          </p>
        )}

        <button
          type="submit"
          disabled={enviando}
          className="rounded-lg bg-brand px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {enviando
            ? modo === "login"
              ? "Entrando..."
              : "Enviando solicitação..."
            : modo === "login"
              ? "Entrar"
              : "Enviar solicitação de cadastro"}
        </button>
      </form>
    </div>
  );
}
