import type { IChartApi } from "lightweight-charts";

export interface ChartScreenshotOptions {
  chart: IChartApi;
  container: HTMLElement;
  symbol: string;
  interval: string;
  intervals: readonly string[];
  theme: "dark" | "light";
  lastPriceText?: string;
}

function formatSymbolLabel(symbol: string): string {
  return symbol.endsWith("USDT") ? `${symbol.slice(0, -4)}/USDT` : symbol;
}

function formatIntervalLabel(interval: string): string {
  return interval === "1d" ? "1D" : interval;
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * 将顶部时间周期栏 + 主图 K 线 + 所有可见副图 + 右侧价格轴 + 底部时间轴
 * 合成一张高清 PNG 画布，并叠加副图左上角图例文字。
 */
export function buildChartScreenshotCanvas({
  chart,
  container,
  symbol,
  interval,
  intervals,
  theme,
  lastPriceText,
}: ChartScreenshotOptions): HTMLCanvasElement {
  const chartCanvas = chart.takeScreenshot(true, false);
  const containerRect = container.getBoundingClientRect();
  const dpr = containerRect.width > 0 ? chartCanvas.width / containerRect.width : (window.devicePixelRatio || 1);
  const headerCssHeight = 36;
  const headerHeight = Math.round(headerCssHeight * dpr);

  const output = document.createElement("canvas");
  output.width = chartCanvas.width;
  output.height = chartCanvas.height + headerHeight;
  const ctx = output.getContext("2d");
  if (!ctx) return chartCanvas;

  const isLight = theme === "light";
  const headerBg = isLight ? "#f8f9fb" : "#181a1d";
  const chartBg = isLight ? "#ffffff" : "#212731";
  const borderColor = isLight ? "#dce0e5" : "#2b2d32";
  const textColor = isLight ? "#181a20" : "#eef0f3";
  const mutedColor = isLight ? "#525a65" : "#a1a5ae";
  const activeBg = "#00a88f";
  const activeText = "#ffffff";

  // 1. 背景与顶部时间周期栏
  ctx.fillStyle = chartBg;
  ctx.fillRect(0, 0, output.width, output.height);
  ctx.fillStyle = headerBg;
  ctx.fillRect(0, 0, output.width, headerHeight);
  ctx.fillStyle = borderColor;
  ctx.fillRect(0, headerHeight - Math.max(1, Math.round(dpr)), output.width, Math.max(1, Math.round(dpr)));

  ctx.save();
  ctx.scale(dpr, dpr);
  const cssWidth = output.width / dpr;
  const uiFont = "'PingFang SC', 'PingFang TC', 'Microsoft YaHei', -apple-system, sans-serif";

  // 标的名称
  const symbolText = formatSymbolLabel(symbol);
  ctx.font = `700 13px ${uiFont}`;
  ctx.fillStyle = textColor;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  let cursorX = 12;
  const centerY = headerCssHeight / 2;
  ctx.fillText(symbolText, cursorX, centerY);
  cursorX += ctx.measureText(symbolText).width + 12;

  // 分隔竖线
  ctx.fillStyle = borderColor;
  ctx.fillRect(cursorX, 10, 1, headerCssHeight - 20);
  cursorX += 10;

  // 时间周期列表（包含当前周期高亮）
  const periodList = intervals.includes(interval) ? intervals : [...intervals, interval];
  const nowStamp = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());
  const rightMeta = lastPriceText ? `${lastPriceText}  ·  ${nowStamp} (UTC+8)` : `${nowStamp} (UTC+8)`;
  ctx.font = `500 11px ${uiFont}`;
  const rightMetaW = ctx.measureText(rightMeta).width;
  const maxPeriodRight = cssWidth - rightMetaW - 24;

  ctx.font = `500 12px ${uiFont}`;
  for (const period of periodList) {
    const label = formatIntervalLabel(period);
    const active = period === interval;
    const textW = ctx.measureText(label).width;
    const pillW = textW + 14;
    const pillH = 22;
    if (cursorX + pillW > maxPeriodRight) break;
    if (active) {
      ctx.fillStyle = activeBg;
      roundRectPath(ctx, cursorX, (headerCssHeight - pillH) / 2, pillW, pillH, 4);
      ctx.fill();
      ctx.fillStyle = activeText;
      ctx.font = `600 12px ${uiFont}`;
    } else {
      ctx.fillStyle = mutedColor;
      ctx.font = `500 12px ${uiFont}`;
    }
    ctx.textAlign = "center";
    ctx.fillText(label, cursorX + pillW / 2, centerY);
    cursorX += pillW + 4;
  }

  // 右侧展示现价与北京时间，便于 AI 核对时效与价位
  ctx.font = `500 11px ${uiFont}`;
  ctx.fillStyle = mutedColor;
  ctx.textAlign = "right";
  ctx.fillText(rightMeta, cssWidth - 12, centerY);
  ctx.restore();

  // 2. 绘制 K 线主图 + 副图 + 右侧价格轴 + 底部时间轴
  ctx.drawImage(chartCanvas, 0, headerHeight);

  // 3. 叠加各副图左上角图例文字（MACD / StochRSI / KDJ）
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  const legends = container.querySelectorAll<HTMLElement>(".pane-legend");
  legends.forEach((legend) => {
    const rect = legend.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const baseX = rect.left - containerRect.left;
    const baseY = rect.top - containerRect.top + headerCssHeight;
    const computed = window.getComputedStyle(legend);
    ctx.font = `500 11px ${uiFont}`;
    let x = baseX;
    for (const node of Array.from(legend.childNodes)) {
      const content = node.textContent ?? "";
      if (!content) continue;
      if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as HTMLElement;
        x += 8;
        ctx.fillStyle = el.style.color || computed.color || textColor;
      } else {
        ctx.fillStyle = computed.color || textColor;
      }
      ctx.fillText(content, x, baseY);
      x += ctx.measureText(content).width;
    }
  });
  ctx.restore();

  return output;
}

export async function copyChartScreenshotToClipboard(options: ChartScreenshotOptions): Promise<void> {
  if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
    throw new Error("当前浏览器不支持直接复制图片到剪贴板");
  }
  const canvas = buildChartScreenshotCanvas(options);
  const blobPromise = new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("生成截图失败"));
    }, "image/png");
  });
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blobPromise })]);
}
