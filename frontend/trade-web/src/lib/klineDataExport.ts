import type { Candle } from "./binance.js";
import type { ChartIndicatorSeries } from "./chartIndicators.js";
import { priceScaleFormatter } from "./priceFormat.js";
import { signalRule } from "./signals.js";
import type { SignalMarker } from "./signalMarkerView.js";

export interface KlineAiDataPackInput {
  symbol: string;
  interval: string;
  candles: readonly Candle[];
  indicators: ChartIndicatorSeries | null;
  markers?: readonly SignalMarker[];
  limit?: number;
  now?: Date;
}

const bjStampFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const bjShortFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function fmtPrice(v: number | null | undefined): string {
  return v == null || !Number.isFinite(v) ? "" : priceScaleFormatter(v);
}

function fmtNum(v: number | null | undefined, digits: number): string {
  return v == null || !Number.isFinite(v) ? "" : v.toFixed(digits);
}

function fmtVol(v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v)) return "";
  if (Math.abs(v) >= 1000) return v.toFixed(0);
  if (Math.abs(v) >= 10) return v.toFixed(2);
  return v.toFixed(4);
}

function fmtShortTime(epochSeconds: number): string {
  return bjShortFormatter.format(new Date(epochSeconds * 1000)).replace(/\//g, "-");
}

/**
 * 打包最近 N 根（默认 100 根）K 线与核心指标为紧凑纯文本，方便直接粘贴给 AI 做精确分析。
 */
export function formatKlineAiDataPack({
  symbol,
  interval,
  candles,
  indicators,
  markers = [],
  limit = 100,
  now = new Date(),
}: KlineAiDataPackInput): string {
  const count = Math.min(limit, candles.length);
  const start = Math.max(0, candles.length - count);
  const lastIdx = candles.length - 1;
  const lastCandle = lastIdx >= 0 ? candles[lastIdx] : null;
  const displaySymbol = symbol.endsWith("USDT") ? `${symbol.slice(0, -4)}/USDT` : symbol;
  const displayInterval = interval === "1d" ? "1D" : interval;
  const generatedAt = bjStampFormatter.format(now).replace(/\//g, "-");

  const lines: string[] = [
    `# K线盘面数据 (${displaySymbol} · ${displayInterval})`,
    `生成时间: ${generatedAt} (UTC+8) | 根数: ${count}`,
  ];

  if (lastCandle) {
    lines.push(
      `最新K线: O=${fmtPrice(lastCandle.open)} H=${fmtPrice(lastCandle.high)} L=${fmtPrice(lastCandle.low)} C=${fmtPrice(lastCandle.close)} V=${fmtVol(lastCandle.volume)}`,
    );
  }

  if (indicators && indicators.times.length === candles.length && lastIdx >= 0) {
    const e21 = indicators.ema21[lastIdx];
    const e55 = indicators.ema55[lastIdx];
    const e144 = indicators.ema144[lastIdx];
    const spread = e21 != null && e144 != null && e144 > 0
      ? `${(Math.abs(e21 - e144) / e144 * 100).toFixed(2)}%`
      : "--";
    const st = indicators.supertrend[lastIdx];
    const stText = st?.direction != null && st.value != null
      ? `${st.direction === 1 ? "多" : "空"} ${fmtPrice(st.value)}`
      : "--";
    const boll = indicators.boll[lastIdx];
    const bollText = boll && (boll.upper != null || boll.mid != null || boll.lower != null)
      ? `${fmtPrice(boll.upper)} / ${fmtPrice(boll.mid)} / ${fmtPrice(boll.lower)}`
      : "--";
    const macdPt = indicators.macd[lastIdx];
    const macdText = macdPt
      ? `DIF=${fmtNum(macdPt.dif, 4) || "--"} DEA=${fmtNum(macdPt.dea, 4) || "--"} HIST=${fmtNum(macdPt.histogram, 4) || "--"}`
      : "--";
    const stochPt = indicators.stoch[lastIdx];
    const stochText = stochPt
      ? `%K=${fmtNum(stochPt.k, 2) || "--"} %D=${fmtNum(stochPt.d, 2) || "--"}`
      : "--";
    lines.push(`指标快照: EMA21=${fmtPrice(e21) || "--"} EMA55=${fmtPrice(e55) || "--"} EMA144=${fmtPrice(e144) || "--"} 发散度=${spread} | ST6=${stText}`);
    lines.push(`副图与布林: BOLL(上/中/下)=${bollText} | MACD(${macdText}) | StochRSI(${stochText})`);
  }

  const windowStartSec = start < candles.length ? candles[start].time : 0;
  const recentSignals = markers
    .filter((m) => m.time >= windowStartSec && m.details?.signalType)
    .sort((a, b) => b.time - a.time)
    .slice(0, 10);
  if (recentSignals.length > 0) {
    const items = recentSignals.map((m) => {
      const ruleName = signalRule(m.details!.signalType!).name;
      const dir = m.details!.direction === "long" ? "多" : "空";
      const bars = typeof m.details!.crossBars === "number" ? `(${m.details!.crossBars}根)` : "";
      return `${fmtShortTime(m.time)} ${ruleName}[${dir}]${bars}`;
    });
    lines.push(`近${count}根信号: ${items.join(" ; ")}`);
  }

  lines.push("");
  lines.push("time_utc8,open,high,low,close,vol,ema21,ema55,ema144,st6_dir,st6_val,macd_dif,macd_dea,macd_hist,stoch_k,stoch_d");

  const aligned = indicators && indicators.times.length === candles.length ? indicators : null;
  for (let i = start; i < candles.length; i += 1) {
    const c = candles[i];
    const e21 = aligned ? fmtPrice(aligned.ema21[i]) : "";
    const e55 = aligned ? fmtPrice(aligned.ema55[i]) : "";
    const e144 = aligned ? fmtPrice(aligned.ema144[i]) : "";
    const st = aligned?.supertrend[i];
    const stDir = st?.direction === 1 ? "U" : st?.direction === -1 ? "D" : "";
    const stVal = st?.value != null ? fmtPrice(st.value) : "";
    const m = aligned?.macd[i];
    const s = aligned?.stoch[i];
    lines.push([
      fmtShortTime(c.time),
      fmtPrice(c.open),
      fmtPrice(c.high),
      fmtPrice(c.low),
      fmtPrice(c.close),
      fmtVol(c.volume),
      e21,
      e55,
      e144,
      stDir,
      stVal,
      fmtNum(m?.dif, 4),
      fmtNum(m?.dea, 4),
      fmtNum(m?.histogram, 4),
      fmtNum(s?.k, 2),
      fmtNum(s?.d, 2),
    ].join(","));
  }

  return lines.join("\n");
}

export async function copyTextToClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "true");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(area);
  if (!ok) throw new Error("剪贴板写入失败");
}
