import type { Candle } from "./binance.js";
import { buildChartIndicators } from "./chartIndicators.js";

export const ENTRY_INDICATOR_INTERVALS = [
  { value: "3m", label: "3 分钟", seconds: 180 },
  { value: "15m", label: "15 分钟", seconds: 900 },
  { value: "1h", label: "1 小时", seconds: 3600 },
  { value: "4h", label: "4 小时", seconds: 14_400 },
] as const;

export type EntryIndicatorInterval = (typeof ENTRY_INDICATOR_INTERVALS)[number]["value"];
export type EntryIndicatorMap = Record<EntryIndicatorInterval, EntryIndicatorSnapshot>;

export type MacdCrossState = "金叉" | "死叉";
export type MacdZeroZone = "0 轴上方" | "0 轴下方";

export interface EntryIndicatorSnapshot {
  stochRsi: number | null;
  macd: number | null;
  macdCross: MacdCrossState | null;
  macdZone: MacdZeroZone | null;
}

export type IndicatorBias = "建议做多" | "建议做空" | "无偏向" | "持续观察";

export type KeyLevelOption = "ema144" | "ema55" | "ema21" | "manual";
export type ReversalCandleOption = "yes" | "no";
export type FibChecklistOption = "小于 0.5" | "0.5" | "0.618" | "0.786" | "大于 0.786";
export type EntryDirection = "long" | "short" | null;
export type EntryScoreLevel = "strong" | "good" | "caution" | "avoid" | "incomplete";

export interface EntryScoreItem {
  score: number;
  max: number;
  note: string;
}

export interface EntryScoreBreakdown {
  stoch: EntryScoreItem;
  macd: EntryScoreItem;
  keyLevel: EntryScoreItem;
  reversal: EntryScoreItem;
  fib: EntryScoreItem;
}

export interface EntryChecklistEvaluation {
  score: number;
  maxScore: 100;
  complete: boolean;
  doneCount: number;
  level: EntryScoreLevel;
  grade: string;
  verdict: string;
  advice: string;
  warnings: string[];
  breakdown: EntryScoreBreakdown;
}

export interface EntryChecklistState {
  orderInterval: EntryIndicatorInterval | null;
  stochIntervals: EntryIndicatorInterval[];
  macdIntervals: EntryIndicatorInterval[];
  keyLevelIntervals: EntryIndicatorInterval[];
  keyLevels: KeyLevelOption[];
  reversalCandle: ReversalCandleOption | null;
  fibLevels: FibChecklistOption[];
}

export const KEY_LEVEL_OPTIONS: ReadonlyArray<{ id: KeyLevelOption; label: string }> = [
  { id: "ema144", label: "ema144" },
  { id: "ema55", label: "ema55" },
  { id: "ema21", label: "ema21" },
  { id: "manual", label: "手动支撑位/压力位" },
];

export const REVERSAL_CANDLE_OPTIONS: ReadonlyArray<{ id: ReversalCandleOption; label: string }> = [
  { id: "yes", label: "有" },
  { id: "no", label: "无" },
];

export const FIB_CHECKLIST_OPTIONS: readonly FibChecklistOption[] = [
  "小于 0.5",
  "0.5",
  "0.618",
  "0.786",
  "大于 0.786",
];

export function createEmptyEntryIndicatorMap(): EntryIndicatorMap {
  return {
    "3m": { stochRsi: null, macd: null, macdCross: null, macdZone: null },
    "15m": { stochRsi: null, macd: null, macdCross: null, macdZone: null },
    "1h": { stochRsi: null, macd: null, macdCross: null, macdZone: null },
    "4h": { stochRsi: null, macd: null, macdCross: null, macdZone: null },
  };
}

export function createEmptyEntryChecklist(): EntryChecklistState {
  return {
    orderInterval: null,
    stochIntervals: [],
    macdIntervals: [],
    keyLevelIntervals: [],
    keyLevels: [],
    reversalCandle: null,
    fibLevels: [],
  };
}

export function countEntryChecklistDone(state: EntryChecklistState): number {
  const required = state.orderInterval;
  let done = 0;
  if (state.stochIntervals.length > 0 && (!required || state.stochIntervals.includes(required))) done += 1;
  if (state.macdIntervals.length > 0 && (!required || state.macdIntervals.includes(required))) done += 1;
  if (
    state.keyLevels.length > 0
    && state.keyLevelIntervals.length > 0
    && (!required || state.keyLevelIntervals.includes(required))
  ) {
    done += 1;
  }
  if (state.reversalCandle !== null) done += 1;
  if (state.fibLevels.length > 0) done += 1;
  return done;
}

export function isEntryChecklistComplete(state: EntryChecklistState): boolean {
  return state.orderInterval !== null && countEntryChecklistDone(state) === 5;
}

export function stochRsiBias(value: number | null): IndicatorBias {
  if (value === null || !Number.isFinite(value)) return "无偏向";
  if (value < 20) return "建议做多";
  if (value > 80) return "建议做空";
  return "无偏向";
}

export function macdBias(cross: MacdCrossState | null, zone: MacdZeroZone | null): IndicatorBias {
  if (zone === "0 轴上方" && cross === "死叉") return "建议做多";
  if (zone === "0 轴下方" && cross === "金叉") return "建议做空";
  return "持续观察";
}

export function extractEntryIndicators(candles: Candle[]): EntryIndicatorSnapshot {
  if (!candles.length) {
    return { stochRsi: null, macd: null, macdCross: null, macdZone: null };
  }
  const indicators = buildChartIndicators(candles);
  const lastIndex = indicators.times.length - 1;
  const stochRsi = indicators.stoch[lastIndex]?.k ?? null;
  const macdPoint = indicators.macd[lastIndex];
  const macd = macdPoint?.histogram ?? null;
  const hasDifDea = macdPoint && macdPoint.dif !== null && macdPoint.dea !== null;
  const macdCross: MacdCrossState | null = hasDifDea
    ? (macdPoint.dif! >= macdPoint.dea! ? "金叉" : "死叉")
    : null;
  const macdZone: MacdZeroZone | null = hasDifDea
    ? (macdPoint.dif! >= 0 && macdPoint.dea! >= 0
      ? "0 轴上方"
      : macdPoint.dif! < 0 && macdPoint.dea! < 0
        ? "0 轴下方"
        : (macdPoint.dif! + macdPoint.dea! >= 0 ? "0 轴上方" : "0 轴下方"))
    : null;
  return { stochRsi, macd, macdCross, macdZone };
}

export function formatStochRsi(value: number | null, digits: 1 | 2 = 2): string {
  return value === null || !Number.isFinite(value) ? "—" : value.toFixed(digits);
}

export function formatMacdValue(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  if (abs > 0 && abs < 0.0001) return value.toFixed(6);
  return value.toFixed(4);
}

const KEY_LEVEL_SCORES: Record<KeyLevelOption, number> = {
  ema144: 20,
  manual: 20,
  ema55: 17,
  ema21: 14,
};

const FIB_SCORES: Record<FibChecklistOption, number> = {
  "小于 0.5": 8,
  "0.5": 16,
  "0.618": 20,
  "0.786": 16,
  "大于 0.786": 6,
};

const CORE_FIB_SET = new Set<FibChecklistOption>(["0.5", "0.618", "0.786"]);

export function evaluateEntryChecklist(
  state: EntryChecklistState,
  indicators: EntryIndicatorMap,
  direction: EntryDirection = null,
): EntryChecklistEvaluation {
  const required = state.orderInterval;
  const snap = required ? indicators[required] : null;
  const doneCount = countEntryChecklistDone(state);
  const complete = isEntryChecklistComplete(state);
  const warnings: string[] = [];
  let hasDirectionConflict = false;

  // 1. StochRSI (0-20)
  const stochChecked = Boolean(required && state.stochIntervals.includes(required));
  let stochScore = 0;
  let stochNote = "未确认";
  if (stochChecked) {
    const val = snap?.stochRsi ?? null;
    if (val === null || !Number.isFinite(val)) {
      stochScore = 10;
      stochNote = "数据待加载";
    } else if (direction === "long") {
      if (val < 20) {
        stochScore = 20;
        stochNote = "超卖顺向";
      } else if (val > 80) {
        stochScore = 0;
        stochNote = "超买冲突";
        hasDirectionConflict = true;
        warnings.push("StochRSI 处于超买区（>80），与做多方向冲突");
      } else {
        stochScore = 10;
        stochNote = "中性区";
      }
    } else if (direction === "short") {
      if (val > 80) {
        stochScore = 20;
        stochNote = "超买顺向";
      } else if (val < 20) {
        stochScore = 0;
        stochNote = "超卖冲突";
        hasDirectionConflict = true;
        warnings.push("StochRSI 处于超卖区（<20），与做空方向冲突");
      } else {
        stochScore = 10;
        stochNote = "中性区";
      }
    } else if (val < 20) {
      stochScore = 20;
      stochNote = "超卖偏多";
    } else if (val > 80) {
      stochScore = 20;
      stochNote = "超买偏空";
    } else {
      stochScore = 10;
      stochNote = "中性区";
    }
  }

  // 2. MACD (0-20)
  const macdChecked = Boolean(required && state.macdIntervals.includes(required));
  let macdScore = 0;
  let macdNote = "未确认";
  if (macdChecked) {
    const cross = snap?.macdCross ?? null;
    const zone = snap?.macdZone ?? null;
    const bias = macdBias(cross, zone);
    if (!cross || !zone) {
      macdScore = 10;
      macdNote = "数据待加载";
    } else if (direction === "long") {
      if (bias === "建议做多") {
        macdScore = 20;
        macdNote = "顺向信号";
      } else if (bias === "建议做空") {
        macdScore = 0;
        macdNote = "逆向信号";
        hasDirectionConflict = true;
        warnings.push("MACD 为 0 轴下方金叉（偏空），与做多方向冲突");
      } else if (zone === "0 轴上方") {
        macdScore = 12;
        macdNote = "顺势延续";
      } else {
        macdScore = 6;
        macdNote = "0 轴下方";
        warnings.push("MACD 仍位于 0 轴下方，多头动量未占优");
      }
    } else if (direction === "short") {
      if (bias === "建议做空") {
        macdScore = 20;
        macdNote = "顺向信号";
      } else if (bias === "建议做多") {
        macdScore = 0;
        macdNote = "逆向信号";
        hasDirectionConflict = true;
        warnings.push("MACD 为 0 轴上方死叉（偏多），与做空方向冲突");
      } else if (zone === "0 轴下方") {
        macdScore = 12;
        macdNote = "顺势延续";
      } else {
        macdScore = 6;
        macdNote = "0 轴上方";
        warnings.push("MACD 仍位于 0 轴上方，空头动量未占优");
      }
    } else if (bias === "建议做多" || bias === "建议做空") {
      macdScore = 20;
      macdNote = bias;
    } else {
      macdScore = 10;
      macdNote = "持续观察";
    }
  }

  // 3. 关键位置 (0-25)
  const keyLevelChecked = Boolean(
    required
    && state.keyLevelIntervals.includes(required)
    && state.keyLevels.length > 0,
  );
  let keyLevelScore = 0;
  let keyLevelNote = "未确认";
  if (keyLevelChecked) {
    const maxBase = Math.max(...state.keyLevels.map((opt) => KEY_LEVEL_SCORES[opt]));
    const bonus = state.keyLevels.length >= 2 ? 5 : 0;
    keyLevelScore = Math.min(25, maxBase + bonus);
    if (state.keyLevels.length >= 2) {
      keyLevelNote = "多重共振";
    } else if (maxBase >= 20) {
      keyLevelNote = "强关键位";
    } else if (maxBase >= 17) {
      keyLevelNote = "中期均线";
    } else {
      keyLevelNote = "短期均线";
    }
  }

  // 4. 反转 K 线 (0-15)
  let reversalScore = 0;
  let reversalNote = "未确认";
  if (state.reversalCandle === "yes") {
    reversalScore = 15;
    reversalNote = "有反转K";
  } else if (state.reversalCandle === "no") {
    reversalScore = 4;
    reversalNote = "无反转K";
    warnings.push("暂无反转 K 线确认，属于左侧博弈");
  }

  // 5. 斐波那契 (0-20)
  let fibScore = 0;
  let fibNote = "未确认";
  if (state.fibLevels.length > 0) {
    const scores = state.fibLevels.map((opt) => FIB_SCORES[opt]);
    const allCore = state.fibLevels.every((opt) => CORE_FIB_SET.has(opt));
    fibScore = allCore
      ? Math.max(...scores)
      : Math.round(scores.reduce((sum, item) => sum + item, 0) / scores.length);
    if (state.fibLevels.includes("0.618") && allCore) {
      fibNote = "黄金分割";
    } else if (allCore) {
      fibNote = "有效回撤";
    } else if (state.fibLevels.includes("大于 0.786")) {
      fibNote = "深幅回撤";
    } else {
      fibNote = "浅幅回撤";
    }
    if (state.fibLevels.includes("小于 0.5")) {
      warnings.push("斐波那契小于 0.5，回撤偏浅、盈亏比受限");
    }
    if (state.fibLevels.includes("大于 0.786")) {
      warnings.push("斐波那契大于 0.786，原趋势结构面临破坏风险");
    }
  }

  const score = stochScore + macdScore + keyLevelScore + reversalScore + fibScore;
  const breakdown: EntryScoreBreakdown = {
    stoch: { score: stochScore, max: 20, note: stochNote },
    macd: { score: macdScore, max: 20, note: macdNote },
    keyLevel: { score: keyLevelScore, max: 25, note: keyLevelNote },
    reversal: { score: reversalScore, max: 15, note: reversalNote },
    fib: { score: fibScore, max: 20, note: fibNote },
  };

  if (!complete) {
    return {
      score,
      maxScore: 100,
      complete: false,
      doneCount,
      level: "incomplete",
      grade: "待完成",
      verdict: `待完成校验（${doneCount}/5）`,
      advice: required
        ? "请完成当前开单周期的全部 5 项校验，系统将输出最终评级与开仓建议。"
        : "请先在顶部选择开单周期，并完成下方 5 项校验。",
      warnings,
      breakdown,
    };
  }

  let level: EntryScoreLevel;
  let grade: string;
  let verdict: string;
  let advice: string;

  if (hasDirectionConflict) {
    if (score >= 55) {
      level = "caution";
      grade = "B";
      verdict = "指标冲突 · 谨慎观察";
      advice = "虽有结构位支撑，但动量指标与当前开仓方向存在直接冲突，建议等待指标拐头或降仓试错。";
    } else {
      level = "avoid";
      grade = "C";
      verdict = "不建议开仓";
      advice = "指标方向冲突且结构条件偏弱，胜率与盈亏比不足，建议放弃本次入场。";
    }
  } else if (score >= 85) {
    level = "strong";
    grade = "S";
    verdict = "强烈建议开仓";
    advice = "动量、关键位、K 线形态与斐波那契高度共振，可按交易计划果断执行并严守止损。";
  } else if (score >= 70) {
    level = "good";
    grade = "A";
    verdict = "建议开仓";
    advice = "核心开仓条件基本齐全，具备执行依据，建议按计划仓位入场并做好止损保护。";
  } else if (score >= 55) {
    level = "caution";
    grade = "B";
    verdict = "谨慎观察";
    advice = "信号存在明显短板，建议继续等待反转 K 线或更佳回撤位，若左侧参与宜减半仓位。";
  } else {
    level = "avoid";
    grade = "C";
    verdict = "不建议开仓";
    advice = "综合得分偏低，入场优势不足，建议耐心等待下一次高胜率结构机会。";
  }

  if (direction === null) {
    const sBias = stochRsiBias(snap?.stochRsi ?? null);
    const mBias = macdBias(snap?.macdCross ?? null, snap?.macdZone ?? null);
    if (sBias === "建议做多" && mBias === "建议做多") {
      advice += "（当前指标共振偏向做多；填写止损价后将自动核对方向冲突。）";
    } else if (sBias === "建议做空" && mBias === "建议做空") {
      advice += "（当前指标共振偏向做空；填写止损价后将自动核对方向冲突。）";
    } else {
      advice += "（填写止损价后将按实际多空方向自动校验指标冲突。）";
    }
  }

  return {
    score,
    maxScore: 100,
    complete: true,
    doneCount,
    level,
    grade,
    verdict,
    advice,
    warnings,
    breakdown,
  };
}
