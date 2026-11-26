import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, FlaskConical, TriangleAlert, Wrench } from "lucide-react";
import { BarChart, ChartCard, DonutChart, HBarList } from "../components/Charts";
import { useAuth } from "../auth";
import { useData } from "../data";
import { STATUS_EQUIPAMENTO } from "../entities";
import { useSettings } from "../hooks/useSettings";

export function Overview() {
  const { data } = useData();
  const { settings } = useSettings();
  const { user } = useAuth();
  const navigate = useNavigate();

  const role = user?.tipoUsuario;
  const isAdmin = role === "ADMINISTRADOR";
  const isCoord = role === "COORDENADOR_LABORATORIO";
  const isResp = role === "RESPONSAVEL_EQUIPAMENTO";
  const isInterno = role === "INTERNO_UFF";
  const isExterno = role === "EXTERNO";

  const [labSelecionadoId, setLabSelecionadoId] = useState<number | null>(null);
  const labSelecionado = data.laboratorios.find((l) => Number(l.id) === labSelecionadoId) ?? null;

  // ==================== VISÃO DO SOLICITANTE (INTERNO UFF E EXTERNO) ====================
  if (isInterno || isExterno) {
    const equipamentosDoLab = labSelecionado
      ? data.equipamentos.filter((e) => Number(e.laboratorioId) === Number(labSelecionado.id))
      : [];

    const labDoEquip = new Map(data.equipamentos.map((e) => [e.id, e.laboratorioId]));
    const usoPorLab = data.laboratorios
      .map((l) => ({
        nome: String(l.nome),
        n: data.servicos.filter((sv) => labDoEquip.get(Number(sv.equipamentoId)) === l.id).length,
      }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 6);
    const maxLab = Math.max(1, ...usoPorLab.map((l) => l.n));
    const usoLabItems = usoPorLab.some((l) => l.n > 0)
      ? usoPorLab.map((l) => ({
          label: l.nome,
          pct: (l.n / maxLab) * 100,
          color: "#0873d6",
          detail: `${l.n} ${l.n === 1 ? "registro" : "registros"}`,
        }))
      : [];

    return (
      <section>
        <h1 className="text-2xl font-extrabold tracking-tight">
          {isExterno ? "Catálogo de Laboratórios e Equipamentos" : "Visão Geral"}
        </h1>
        <p className="text-[15px]">
          Selecione um laboratório abaixo para visualizar os equipamentos disponíveis para agendamento.
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
          <div className="rounded-lg bg-neutral-50 px-4 py-3 dark:bg-neutral-900">
            <dt className="text-[12px] text-neutral-500">Laboratórios disponíveis</dt>
            <dd className="text-2xl font-bold tabular-nums">{data.laboratorios.length}</dd>
          </div>
          <div className="rounded-lg bg-neutral-50 px-4 py-3 dark:bg-neutral-900">
            <dt className="text-[12px] text-neutral-500">Meus pedidos de uso</dt>
            <dd className="text-2xl font-bold tabular-nums">{data.servicos.length}</dd>
          </div>
          <div className="rounded-lg bg-neutral-50 px-4 py-3 dark:bg-neutral-900">
            <dt className="text-[12px] text-neutral-500">Meus projetos</dt>
            <dd className="text-2xl font-bold tabular-nums">{data.projetos.length}</dd>
          </div>
        </dl>

        <h2 className="mb-3 mt-8 text-[15px] font-bold">Laboratórios da UFF</h2>
        {data.laboratorios.length === 0 ? (
          <p className="text-[13px] text-neutral-500">Nenhum laboratório cadastrado no momento.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.laboratorios.map((lab) => {
              const ativosLab = data.equipamentos.filter(
                (e) => Number(e.laboratorioId) === Number(lab.id),
              );
              const disponiveis = ativosLab.filter(
                (e) => e.statusOperacionalidade === "DISPONIVEL",
              ).length;
              const selecionado = Number(lab.id) === labSelecionadoId;

              return (
                <button
                  key={lab.id}
                  type="button"
                  onClick={() => setLabSelecionadoId(selecionado ? null : Number(lab.id))}
                  className={[
                    "flex flex-col justify-between rounded-lg border p-4 text-left transition-colors",
                    selecionado
                      ? "border-brand bg-brand/5 dark:bg-brand/10"
                      : "border-neutral-200 bg-white hover:border-brand/50 dark:border-neutral-800 dark:bg-neutral-950",
                  ].join(" ")}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-bold">
                        <FlaskConical size={15} className="text-brand" />
                        {String(lab.nome)}
                      </span>
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                        {disponiveis} {disponiveis === 1 ? "disponível" : "disponíveis"}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-neutral-500">
                      Sala/Bloco: {String(lab.localizacao ?? "—")}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-brand">
                    {selecionado ? "Ocultar equipamentos" : "Ver equipamentos"}
                    <ArrowRight size={13} />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {labSelecionado && (
          <div className="mt-6 rounded-lg border border-neutral-200 bg-neutral-50/60 p-4 dark:border-neutral-800 dark:bg-neutral-900/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-bold">
                  Equipamentos em {String(labSelecionado.nome)}
                </h3>
                <p className="text-[12px] text-neutral-500">
                  Equipamentos disponíveis podem ser solicitados na aba Serviços.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/servicos")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-brand-dark"
              >
                Solicitar uso <ArrowRight size={14} />
              </button>
            </div>

            {equipamentosDoLab.length === 0 ? (
              <p className="mt-4 text-[13px] text-neutral-500">
                Nenhum equipamento cadastrado neste laboratório.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {equipamentosDoLab.map((eq) => {
                  const disponivel = eq.statusOperacionalidade === "DISPONIVEL";
                  const statusLabel =
                    STATUS_EQUIPAMENTO.find((s) => s.value === eq.statusOperacionalidade)?.label ??
                    String(eq.statusOperacionalidade);

                  return (
                    <div
                      key={eq.id}
                      className="flex flex-col justify-between rounded-lg border border-neutral-200 bg-white p-3.5 dark:border-neutral-800 dark:bg-neutral-950"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[13px] font-bold">
                            <Wrench size={14} className="shrink-0 text-neutral-400" />
                            {String(eq.nome)}
                          </span>
                          <span
                            className={[
                              "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                              disponivel
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                                : "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
                            ].join(" ")}
                          >
                            {statusLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-[12px] text-neutral-500">
                          {[eq.fabricante, eq.modelo].filter(Boolean).join(" · ") || "Sem modelo informado"}
                        </p>
                      </div>
                      {disponivel && (
                        <div className="mt-3 flex items-center gap-1 text-[12px] font-medium text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 size={13} /> Pronto para agendamento
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {isInterno && (
          <div className="mt-8">
            <h2 className="mb-3 text-[15px] font-bold">Indicadores Institucionais UFF</h2>
            <div className="grid gap-4 lg:grid-cols-2">
              <ChartCard title="Uso por laboratório" hint="Demanda registrada nos laboratórios da UFF">
                <HBarList items={usoLabItems} empty="Sem registros de uso ainda." />
              </ChartCard>
            </div>
          </div>
        )}
      </section>
    );
  }

  // ==================== VISÃO DE GESTÃO / OPERAÇÃO (ADMIN, COORDENADOR, RESPONSÁVEL) ====================
  const disponiveisCount = data.equipamentos.filter(
    (e) => e.statusOperacionalidade === "DISPONIVEL",
  ).length;
  const usosPendentes = data.servicos.filter((s) => s.status === "SOLICITADO").length;
  const manutencoesAbertas = data.manutencao.filter((m) => m.status === "ABERTA").length;

  const totals: [string, number][] = isAdmin
    ? [
        ["Usuários", data.usuarios.length],
        ["Laboratórios", data.laboratorios.length],
        ["Equipamentos", data.equipamentos.length],
        ["Projetos", data.projetos.length],
        ["Registros de uso", data.servicos.length],
      ]
    : isResp
      ? [
          ["Meus equipamentos", data.equipamentos.length],
          ["Disponíveis", disponiveisCount],
          ["Registros de uso", data.servicos.length],
          ["Manutenções abertas", manutencoesAbertas],
        ]
      : [
          ["Meus laboratórios", data.laboratorios.length],
          ["Equipamentos", data.equipamentos.length],
          ["Usos pendentes", usosPendentes],
          ["Manutenções abertas", manutencoesAbertas],
        ];

  const statusColors = ["#2ca02c", "#0873d6", "#ff7f0e", "#d62728", "#6b7280", "#9ca3af"];
  const porEstado = STATUS_EQUIPAMENTO.map((s, i) => ({
    label: s.label,
    color: statusColors[i % statusColors.length],
    value: data.equipamentos.filter((e) => e.statusOperacionalidade === s.value).length,
  }));

  const porTipo = [
    { label: "Corretiva", valor: "CORRETIVA", color: "#ff7f0e" },
    { label: "Preventiva", valor: "PREVENTIVA", color: "#0873d6" },
    { label: "Preditiva", valor: "PREDITIVA", color: "#2ca02c" },
  ].map((t) => ({
    label: t.label,
    color: t.color,
    value: data.manutencao.filter((m) => m.tipo === t.valor).length,
  }));

  const now = new Date();
  const meses = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const nome = d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
    return { key, label: nome.charAt(0).toUpperCase() + nome.slice(1) };
  });
  const usoPorMes = meses.map((m) => ({
    label: m.label,
    value: data.servicos.filter((sv) => String(sv.dataInicio).startsWith(m.key)).length,
  }));

  const vidaUtil = data.equipamentos
    .filter((e) => Number(e.vidaUtilEstimadaHoras) > 0)
    .map((e) => {
      const uso = Number(e.horasUsoAcumuladas) || 0;
      const vida = Number(e.vidaUtilEstimadaHoras);
      const pct = (uso / vida) * 100;
      const color =
        pct >= settings.vidaUtilAlerta
          ? "#d62728"
          : pct >= settings.vidaUtilAlerta * 0.75
            ? "#ff7f0e"
            : "#2ca02c";
      return { label: String(e.nome), pct, color, detail: `${Math.round(pct)}% · ${uso}/${vida} h` };
    })
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 6);

  const labDoEquip = new Map(data.equipamentos.map((e) => [e.id, e.laboratorioId]));
  const usoPorLab = data.laboratorios
    .map((l) => ({
      nome: String(l.nome),
      n: data.servicos.filter((sv) => labDoEquip.get(Number(sv.equipamentoId)) === l.id).length,
    }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 6);
  const maxLab = Math.max(1, ...usoPorLab.map((l) => l.n));
  const usoLabItems = usoPorLab.some((l) => l.n > 0)
    ? usoPorLab.map((l) => ({
        label: l.nome,
        pct: (l.n / maxLab) * 100,
        color: "#0873d6",
        detail: `${l.n} ${l.n === 1 ? "registro" : "registros"}`,
      }))
    : [];

  const alerts = data.equipamentos.flatMap((e) => {
    const motivos: string[] = [];
    if (e.statusOperacionalidade === "INOPERANTE") motivos.push("inoperante");
    if (e.statusOperacionalidade === "COM_RESTRICOES") motivos.push("com restrições");
    const desempenho = Number(e.percentualDesempenho);
    if (e.percentualDesempenho != null && desempenho < settings.desempenhoMinimo) {
      motivos.push(`desempenho em ${desempenho}%`);
    }
    const vida = Number(e.vidaUtilEstimadaHoras);
    const uso = Number(e.horasUsoAcumuladas) || 0;
    if (vida > 0 && (uso / vida) * 100 >= settings.vidaUtilAlerta) {
      motivos.push(`${Math.round((uso / vida) * 100)}% da vida útil consumida`);
    }
    return motivos.length ? [{ id: e.id, nome: String(e.nome), motivos }] : [];
  });

  const subtitulo = isAdmin
    ? "Panorama institucional de usuários, estrutura e utilização da plataforma."
    : isResp
      ? "Acompanhamento operacional dos equipamentos sob sua responsabilidade."
      : "Resumo operacional dos laboratórios e ativos sob sua coordenação.";

  return (
    <section>
      <h1 className="text-2xl font-extrabold tracking-tight">Visão Geral</h1>
      <p className="text-[15px]">{subtitulo}</p>

      <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        {totals.map(([label, n]) => (
          <div key={label} className="rounded-lg bg-neutral-50 px-4 py-3 dark:bg-neutral-900">
            <dt className="text-[12px] text-neutral-500">{label}</dt>
            <dd className="text-2xl font-bold tabular-nums">{n}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <ChartCard title="Registros de uso por mês" hint="Demanda pelos equipamentos nos últimos 6 meses">
            <BarChart data={usoPorMes} unit="Registros" empty="Sem registros de uso ainda. Crie um serviço." />
          </ChartCard>
        </div>
        <ChartCard title="Vida útil consumida" hint="Horas de uso x vida útil estimada; vermelho passa do limite definido em Configurações">
          <HBarList items={vidaUtil} empty="Informe a vida útil estimada ao cadastrar equipamentos." />
        </ChartCard>
        {!isResp && (
          <ChartCard title="Uso por laboratório" hint="Registros de uso nos equipamentos de cada laboratório">
            <HBarList items={usoLabItems} empty="Sem registros de uso ainda." />
          </ChartCard>
        )}
        <ChartCard title="Equipamentos por estado" hint="Operacionalidade atual dos ativos">
          {data.equipamentos.length === 0
            ? <p className="m-auto text-[13px] text-neutral-500">Sem dados ainda. Cadastre equipamentos.</p>
            : <DonutChart data={porEstado} centerLabel="equipamentos" />}
        </ChartCard>
        <ChartCard title="Manutenções por tipo" hint="Quanto maior a parte preventiva e preditiva, mais proativa é a gestão">
          <BarChart data={porTipo} unit="Ordens" empty="Sem dados ainda. Crie ordens em Manutenção." />
        </ChartCard>
      </div>

      {(isCoord || isResp) && (
        <>
          <h2 className="mb-2 mt-8 text-[15px] font-bold">Precisam de atenção</h2>
          {alerts.length === 0 ? (
            <p className="text-[13px] text-neutral-500">Nenhum equipamento fora dos limites definidos em Configurações.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {alerts.map((a) => (
                <li key={a.id} className="flex items-center gap-2 rounded-lg bg-amber-50 px-4 py-2.5 text-[13px] text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                  <TriangleAlert size={15} className="shrink-0" />
                  <span><strong>{a.nome}</strong>: {a.motivos.join(", ")}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
