import React from "react";
import Link from "next/link";
import AnimatedNumber from "./AnimatedNumber";

// Peças de gráfico da dashboard. Sem estado: quando o servidor devolve o período
// novo, o React só troca o recorte (clip-path) e a transição CSS faz a barra
// deslizar até o valor novo — no mesmo tempo e curva do AnimatedNumber.
//
// clip-path em vez de largura: não mexe no layout de nada em volta e mantém a
// ponta arredondada certa em qualquer tamanho.
//
// Regras seguidas (skill de dataviz): barra fina com a ponta de dado
// arredondada e a base reta; 2px de respiro entre segmentos em vez de borda;
// texto nunca na cor da série — a cor fica no marcador ao lado do nome.

export const BAR_MOTION = "transition-[clip-path] duration-[420ms] ease-fluid";

const clamp = (n: number) => Math.max(0, Math.min(100, n));

/** `icon` (já na cor da série) toma o lugar da bolinha, como no Pix e no cartão. */
export type Part = { label: string; cents: number; count: number; color: string; icon?: React.ReactNode };

export type BreakdownRow = Part & {
  /** Última coluna (aprovação, ticket...). */
  last: React.ReactNode;
  lastNote?: string;
  lastHint?: string;
};

/**
 * Detalhamento em TABELA: cada método/dispositivo numa linha, com as colunas
 * alinhadas — vendas, valor, participação no total e uma última coluna própria
 * de cada cartão (aprovação, ticket). Comparar é ler de cima para baixo na
 * mesma coluna, em vez de caçar números nas pontas do cartão.
 */
export function Breakdown({
  rows,
  firstLabel,
  lastLabel,
}: {
  rows: BreakdownRow[];
  firstLabel: string;
  lastLabel: string;
}) {
  const total = rows.reduce((s, r) => s + r.cents, 0);
  const grid =
    "grid grid-cols-[minmax(0,1fr)_3.5rem_minmax(6rem,auto)_minmax(3rem,1fr)_minmax(6rem,auto)] items-center gap-x-4";
  const shareOf = (r: BreakdownRow) => (total > 0 ? (r.cents / total) * 100 : 0);
  return (
    <div role="table" className="min-w-0 text-[13px]">
      {/* Cabeçalho só onde as colunas cabem. No celular cada linha se explica sozinha. */}
      <div role="row" className={`hidden sm:grid ${grid} pb-2.5 text-[12px] text-low`}>
        <span role="columnheader">{firstLabel}</span>
        <span role="columnheader" className="text-right">Vendas</span>
        <span role="columnheader" className="text-right">Valor</span>
        <span role="columnheader">Participação</span>
        <span role="columnheader" className="text-right">{lastLabel}</span>
      </div>
      {rows.map((r) => {
        const share = shareOf(r);
        const pct = total > 0 ? <AnimatedNumber value={share} format="pct" /> : "—";
        const dot = r.icon ?? <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: r.color }} />;
        return (
          <div role="row" key={r.label} className="border-t border-line py-3.5">
            {/* Celular: duas linhas — nome e valor; depois vendas, participação e a última coluna. */}
            <div className="sm:hidden">
              <div className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2">
                  {dot}
                  <span className="truncate font-medium text-hi">{r.label}</span>
                </span>
                <span className="whitespace-nowrap font-semibold tabular-nums text-hi">
                  <AnimatedNumber value={r.cents} format="brl" />
                </span>
              </div>
              <div className={`mt-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 ${r.icon ? "pl-[23px]" : "pl-[18px]"} text-[12.5px] text-low`}>
                <span className="tabular-nums">
                  <AnimatedNumber value={r.count} /> {r.count === 1 ? "venda" : "vendas"} · {pct}
                </span>
                <span className="tabular-nums" title={r.lastHint}>
                  {lastLabel}: <span className="font-semibold text-hi">{r.last}</span>
                  {r.lastNote && <span> ({r.lastNote})</span>}
                </span>
              </div>
            </div>

            {/* Tela maior: colunas alinhadas. */}
            <div className={`hidden sm:grid ${grid}`}>
              <span role="cell" className="flex min-w-0 items-center gap-2">
                {dot}
                <span className="truncate font-medium text-hi">{r.label}</span>
              </span>
              <span role="cell" className="text-right tabular-nums text-mid">
                <AnimatedNumber value={r.count} />
              </span>
              <span role="cell" className="whitespace-nowrap text-right font-semibold tabular-nums text-hi">
                <AnimatedNumber value={r.cents} format="brl" />
              </span>
              <span role="cell" className="flex min-w-0 items-center gap-3">
                <span aria-hidden className="relative h-1.5 min-w-0 flex-1">
                  <span className="absolute inset-0 rounded-full bg-hover" />
                  <span
                    className={`absolute inset-0 ${BAR_MOTION}`}
                    style={{ background: r.color, clipPath: `inset(0 ${clamp(100 - share)}% 0 0 round 999px)` }}
                  />
                </span>
                <span className="w-10 shrink-0 text-right tabular-nums text-low">{pct}</span>
              </span>
              <span role="cell" className="min-w-0 text-right tabular-nums" title={r.lastHint}>
                <span className="whitespace-nowrap font-semibold text-hi">{r.last}</span>
                {r.lastNote && <span className="block truncate text-[11.5px] text-low">{r.lastNote}</span>}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
export type SplitRow = Part & {
  /** Indicador próprio de cada item (aprovação, ticket médio...). */
  metric: React.ReactNode;
  metricNote?: string;
  metricHint?: string;
  /** 0–1: desenha uma barrinha sob o indicador (ex.: taxa de aprovação). */
  metricRate?: number | null;
};

/**
 * Divisão em DUAS partes (Pix × Cartão, Mobile × Desktop): uma barra única de
 * 100% mostra a fatia de cada um no valor vendido, com uma frase que resume
 * quem lidera. Embaixo, um bloco por item com o valor em destaque, as vendas,
 * a fatia e o indicador próprio de cada cartão — sem tabela de cinco colunas.
 */
export function Split({ rows, metricLabel, empty }: { rows: SplitRow[]; metricLabel: string; empty: string }) {
  const total = rows.reduce((s, r) => s + r.cents, 0);
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <SplitHeader rows={rows} empty={empty} />
      <div className="mt-5 grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
        {rows.map((r) => (
          <SplitTile key={r.label} row={r} total={total} metricLabel={metricLabel} />
        ))}
      </div>
    </div>
  );
}

/** Frase de quem lidera + barra única de 100% com a fatia de cada item. */
export function SplitHeader({ rows, empty }: { rows: Part[]; empty: string }) {
  const total = rows.reduce((s, r) => s + r.cents, 0);
  const shareOf = (r: Part) => (total > 0 ? (r.cents / total) * 100 : 0);
  let left = 0;
  return (
    <div className="min-w-0">
      <div aria-hidden className="relative h-2.5 overflow-hidden rounded-full bg-hover">
        {total > 0 &&
          rows.map((r) => {
            const w = shareOf(r);
            const seg = (
              <span
                key={r.label}
                className="absolute inset-y-0 transition-[left,width] duration-[420ms] ease-fluid"
                style={{ left: `calc(${left}% + ${left > 0 ? 1 : 0}px)`, width: `calc(${w}% - ${left > 0 ? 1 : 0}px)`, background: r.color }}
              />
            );
            left += w;
            return seg;
          })}
      </div>
    </div>
  );
}

/** Bloco de um item: valor, vendas, fatia e o indicador próprio. */
export function SplitTile({ row: r, total, metricLabel }: { row: SplitRow; total: number; metricLabel: string }) {
  const share = total > 0 ? (r.cents / total) * 100 : 0;
  const dot = r.icon ?? <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: r.color }} />;
  const rate = r.metricRate == null ? null : clamp(r.metricRate * 100);
  return (
    <div className="flex h-full min-w-0 flex-col rounded-2xl bg-card p-4 ring-1 ring-line">
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2">
          {dot}
          <span className="truncate text-[13px] font-medium text-hi">{r.label}</span>
        </span>
        <span className="shrink-0 rounded-full bg-soft px-2 py-0.5 text-[11.5px] font-medium tabular-nums text-mid ring-1 ring-line">
          {total > 0 ? <AnimatedNumber value={share} format="pct" /> : "—"}
        </span>
      </div>
      <div className="mt-3 whitespace-nowrap text-[20px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-hi">
        <AnimatedNumber value={r.cents} format="brl" />
      </div>
      <div className="mt-1.5 text-[12.5px] tabular-nums text-low">
        <AnimatedNumber value={r.count} /> {r.count === 1 ? "venda" : "vendas"}
      </div>
      <div className="mt-auto pt-4">
        <div className="border-t border-line pt-3" title={r.metricHint}>
          <div className="flex items-baseline justify-between gap-2">
            <span className="whitespace-nowrap text-[12px] text-low">
              {metricLabel}
              {r.metricHint && <span aria-hidden className="ml-1 text-dim">ⓘ</span>}
            </span>
            <span className="whitespace-nowrap text-[15px] font-semibold tabular-nums text-hi">{r.metric}</span>
          </div>
          {rate !== null && (
            <span aria-hidden className="relative mt-2 block h-1 overflow-hidden rounded-full bg-hover">
              <span className={`absolute inset-0 ${BAR_MOTION}`} style={{ background: r.color, clipPath: `inset(0 ${clamp(100 - rate)}% 0 0 round 999px)` }} />
            </span>
          )}
          {r.metricNote && <p className="mt-1.5 text-right text-[11.5px] tabular-nums text-low">{r.metricNote}</p>}
        </div>
      </div>
    </div>
  );
}

export type FunnelStage = {
  label: string;
  /** Nome curto para a coluna ("Dados", "Compra"); o `label` completo vai na dica e na tabela. */
  short?: string;
  value: number;
  done?: boolean;
};

// Altura máxima da coluna, em px. Fixa de propósito: a coluna anima por recorte
// (clip-path) e o número do topo por transform — nada de layout na troca.
const PLOT = 120;
// Espaço acima da coluna mais alta para o número dela.
const HEADROOM = 30;

/**
 * Funil do checkout em COLUNAS, no formato das ferramentas de análise
 * (Mixpanel, funil do Google Analytics): uma coluna por etapa, todas na mesma
 * escala — a primeira é 100%.
 *
 * - A coluna é quem chegou até a etapa, com o número em cima.
 * - Entre as colunas, a % que passou de uma etapa para a outra.
 * - Embaixo: o nome, a % do total e quantos saíram. A etapa com a maior TAXA
 *   de saída leva a marca "maior perda" — é onde vale olhar primeiro.
 *
 * Colunas finas (até 24px) e neutras; só a compra, que é o resultado, leva o
 * tom forte. Uma tabela invisível repete tudo para leitor de tela.
 */
export function Funnel({ stages }: { stages: FunnelStage[] }) {
  const n = stages.length;
  const base = stages[0]?.value ?? 0;
  const pctOf = (v: number) => (base > 0 ? (v / base) * 100 : 0);
  const cols = { gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` };

  const steps = stages.map((s, i) => {
    const prev = i > 0 ? stages[i - 1] : null;
    const drop = prev && prev.value > s.value ? prev.value - s.value : 0;
    return {
      ...s,
      pct: pctOf(s.value),
      drop,
      dropRate: prev && prev.value > 0 ? drop / prev.value : 0,
      /** % de quem estava na etapa anterior e chegou nesta. */
      conv: prev && prev.value > 0 ? (s.value / prev.value) * 100 : null,
    };
  });
  // Maior perda = maior TAXA de saída, não a maior quantidade: a primeira
  // passagem quase sempre perde mais gente em número só por ser a maior.
  const worst = steps.reduce(
    (w, s, i) => (i > 0 && s.drop > 0 && s.dropRate > (steps[w]?.dropRate ?? 0) ? i : w),
    -1,
  );

  // Funil HORIZONTAL: cada etapa é um trecho que afina até a altura da
  // seguinte. A altura segue a % do total, com um piso para a última etapa
  // continuar legível (o número fica dentro dela).
  const FLOOR = 24;
  const hOf = (v: number) => (base > 0 ? FLOOR + ((100 - FLOOR) * v) / base : FLOOR);
  const edges = steps.map((s) => hOf(s.value));
  edges.push(edges[n - 1]);
  const GAP = 0.9;
  const seg = (i: number) => {
    const x0 = i * 100 + (i ? GAP : 0);
    const x1 = (i + 1) * 100 - (i < n - 1 ? GAP : 0);
    const ea = edges[i];
    const eb = edges[i + 1];
    const m = (x0 + x1) / 2;
    const t0 = 50 - ea / 2, t1 = 50 - eb / 2, b0 = 50 + ea / 2, b1 = 50 + eb / 2;
    return `M${x0},${t0} C${m},${t0} ${m},${t1} ${x1},${t1} L${x1},${b1} C${m},${b1} ${m},${b0} ${x0},${b0} Z`;
  };
  // Rampa da cor da marca: a entrada cheia, clareando até a compra.
  const tone = (i: number) => `color-mix(in oklab, var(--viz-accent) ${Math.round(100 - (55 * i) / Math.max(1, n - 1))}%, transparent)`;

  return (
    <div className="flex flex-1 flex-col justify-end">
      {/* Nome de cada etapa, em cima do trecho dela. */}
      <div className="grid gap-x-1" style={cols} aria-hidden>
        {steps.map((s) => (
          <div key={s.label} className="min-w-0 truncate text-center text-[10.5px] font-semibold tracking-tight text-hi sm:text-[14px] sm:tracking-normal" title={s.label}>
            {s.short ?? s.label}
          </div>
        ))}
      </div>

      <div className="relative mb-8 mt-3 h-[140px] sm:mb-0 sm:h-[170px]" aria-hidden>
        <svg viewBox={`0 0 ${n * 100} 100`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {steps.map((s, i) => (
            <path key={s.label} d={seg(i)} fill={tone(i)} style={{ transition: "d 420ms cubic-bezier(.2,.8,.2,1)" }} />
          ))}
        </svg>
        <div className="absolute inset-0 grid" style={cols}>
          {steps.map((s, i) => (
            <div
              key={s.label}
              tabIndex={0}
              className="group/etapa relative flex cursor-default items-center justify-center outline-none"
            >
              <span className="text-[14px] font-semibold tabular-nums text-white [text-shadow:0_1px_2px_rgba(0,0,0,.35)] transition-transform group-hover/etapa:scale-110 sm:text-[17px]">
                <AnimatedNumber value={s.value} />
              </span>
              {/* Detalhes da etapa: só ao passar o mouse (ou tocar). */}
              <div
                className={`pointer-events-none absolute top-full z-20 mt-2 w-max min-w-[140px] rounded-xl bg-raised px-3 py-2.5 text-left opacity-0 shadow-lg ring-1 ring-line transition-opacity duration-150 group-hover/etapa:opacity-100 group-focus-visible/etapa:opacity-100 ${
                  i === 0 ? "left-0" : i === n - 1 ? "right-0" : "left-1/2 -translate-x-1/2"
                }`}
              >
                <div className="text-[12.5px] font-semibold text-hi">{s.label}</div>
                <div className="mt-1.5 flex items-baseline justify-between gap-4 text-[12px]">
                  <span className="text-low">Do total</span>
                  <span className="font-semibold tabular-nums text-hi">{base > 0 ? `${Math.round(s.pct)}%` : "—"}</span>
                </div>
                {i > 0 && (
                  <div className="mt-1 flex items-baseline justify-between gap-4 text-[12px]">
                    <span className="text-low">Saíram aqui</span>
                    <span className={`font-semibold tabular-nums ${i === worst ? "text-rose-600 dark:text-rose-400" : "text-hi"}`}>
                      {s.drop > 0 ? `−${s.drop.toLocaleString("pt-BR")}` : "—"}
                    </span>
                  </div>
                )}
                {i === worst && <div className="mt-1.5 text-[11.5px] font-semibold text-rose-600 dark:text-rose-400">Maior perda do funil</div>}
              </div>
            </div>
          ))}
        </div>
        {/* Passagem de uma etapa para a outra: elipse sobre cada divisa. */}
        {steps.slice(1).map((s, j) => {
          const ruim = j + 1 === worst;
          return (
            <span
              key={s.label}
              className={`absolute top-full z-[1] mt-2 flex min-w-[42px] -translate-x-1/2 items-center justify-center rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums shadow-[0_2px_8px_rgba(0,0,0,.25)] ring-2 sm:top-1/2 sm:mt-0 sm:min-w-[54px] sm:-translate-y-1/2 sm:px-2.5 sm:py-1 sm:text-[12px] ${
                ruim ? "bg-rose-500 text-white ring-card" : "bg-card text-hi ring-card"
              }`}
              style={{ left: `${((j + 1) / n) * 100}%` }}
              title={`${Math.round(s.conv ?? 0)}% de quem estava em ${steps[j].short ?? steps[j].label} chegou em ${s.short ?? s.label}`}
            >
              {s.conv === null ? "—" : <AnimatedNumber value={s.conv} format="pct" />}
            </span>
          );
        })}
      </div>

      <table className="sr-only">
        <caption>Funil do checkout</caption>
        <thead>
          <tr>
            <th scope="col">Etapa</th>
            <th scope="col">Pessoas</th>
            <th scope="col">Do total</th>
            <th scope="col">Passaram da etapa anterior</th>
            <th scope="col">Saíram nesta etapa</th>
          </tr>
        </thead>
        <tbody>
          {steps.map((s, i) => (
            <tr key={s.label}>
              <th scope="row">{s.label}</th>
              <td>{s.value}</td>
              <td>{base > 0 ? `${Math.round(s.pct)}%` : "—"}</td>
              <td>{s.conv === null ? "—" : `${Math.round(s.conv)}%`}</td>
              <td>{i === 0 ? "—" : `${s.drop}${i === worst ? " (maior perda)" : ""}`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Link de texto dos cartões ("Ver todas", "Detalhes"). */
export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex shrink-0 items-center gap-1 rounded text-[12.5px] font-medium text-brand transition-colors hover:text-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 dark:text-brand-bright dark:hover:text-brand-bright/80"
    >
      {children}
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="transition-transform duration-150 ease-fluid group-hover:translate-x-0.5">
        <path d="M9 6l6 6-6 6" />
      </svg>
    </Link>
  );
}
