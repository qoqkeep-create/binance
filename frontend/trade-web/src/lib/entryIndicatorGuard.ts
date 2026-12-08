import type { Candle } from "./binance.js";
import { buildChartIndicators } from "./chartIndicators.js";

export const ENTRY_INDICATOR_INTERVAL = "3m";
export const ENTRY_INDICATOR_SECONDS = 180;

export type MacdCrossState = "金叉" | "死叉";

export interface EntryIndicatorSnapshot {
  stochRsi: number | null;
  macd: number | null;
  macdCross: MacdCrossState | null;
}

export interface EntryConditionCheck {
  ok: boolean;
  warningMessage: string | null;
}

export function extractEntryIndicators(candles: Candle[]): EntryIndicatorSnapshot {
  if (!candles.length) {
    return { stochRsi: null, macd: null, macdCross: null };
  }
  const indicators = buildChartIndicators(candles);
  const lastIndex = indicators.times.length - 1;
  const stochRsi = indicators.stoch[lastIndex]?.k ?? null;
  const macdPoint = indicators.macd[lastIndex];
  const macd = macdPoint?.histogram ?? null;
  const macdCross: MacdCrossState | null =
    macdPoint && macdPoint.dif !== null && macdPoint.dea !== null
      ? (macdPoint.dif >= macdPoint.dea ? "金叉" : "死叉")
      : null;
  return { stochRsi, macd, macdCross };
}

export function formatStochRsi(value: number | null): string {
  return value === null || !Number.isFinite(value) ? "—" : value.toFixed(2);
}

export function formatMacdValue(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  if (abs > 0 && abs < 0.0001) return value.toFixed(6);
  return value.toFixed(4);
}

export function checkEntryCondition(isLong: boolean, snapshot: EntryIndicatorSnapshot): EntryConditionCheck {
  if (snapshot.stochRsi === null || snapshot.macd === null || snapshot.macdCross === null) {
    return { ok: true, warningMessage: null };
  }
  const stochOk = isLong ? snapshot.stochRsi < 20 : snapshot.stochRsi > 80;
  const macdOk = isLong ? snapshot.macdCross === "死叉" : snapshot.macdCross === "金叉";
  if (stochOk && macdOk) {
    return { ok: true, warningMessage: null };
  }
  const threshold = isLong ? 20 : 80;
  const cmp = snapshot.stochRsi < threshold ? `<${threshold}` : snapshot.stochRsi === threshold ? `=${threshold}` : `>${threshold}`;
  const stochText = formatStochRsi(snapshot.stochRsi);
  const macdText = formatMacdValue(snapshot.macd);
  return {
    ok: false,
    warningMessage: `当前不符合开仓条件。stochrsi=${stochText}${cmp} macd =${macdText}（${snapshot.macdCross}），确认要开仓吗？`,
  };
}
