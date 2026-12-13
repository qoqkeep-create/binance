import { useEffect, useRef, useState } from "react";
import { ChartNoAxesCombined, ClipboardPaste, Crosshair, History, LoaderCircle, X } from "lucide-react";
import { accountApi, AccountApiError } from "./lib/account";
import { reviewTime, type ReviewResult, type ReviewTrade } from "./lib/tradeReview";
import "./trade-review.css";

const MAX_BYTES = 1536 * 1024;

async function imageData(file: File) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) throw new Error("请选择 PNG、JPEG 或 WebP 截图");
  if (file.size > 16 * 1024 * 1024) throw new Error("图片超过 16 MB，请裁剪后重试");
  // Re-encode locally to strip metadata and stay below the upload limit.
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("无法读取图片");
    const scale = Math.min(1, 4096 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [1, 0.94, 0.82, 0.7]) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, quality === 1 ? "image/png" : "image/jpeg", quality));
      if (blob && blob.size <= MAX_BYTES) return blob;
    }
    throw new Error("图片过大，请裁剪至交割记录区域");
  } finally {
    bitmap.close();
  }
}

function symbolsOf(trades: ReviewTrade[]) {
  return [...new Set(trades.map((trade) => trade.symbol))];
}

type ReviewProps = { symbol: string; available: readonly string[] };
type DialogProps = ReviewProps & {
  initial?: ReviewResult;
  onClose: () => void;
  onShow: (result: ReviewResult, symbol: string) => void;
};

export function TradeReviewDialog({ symbol, available, initial, onClose, onShow }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const pending = useRef<AbortController | null>(null);
  const [image, setImage] = useState("");
  const [result, setResult] = useState(initial);
  const [choice, setChoice] = useState(symbol);
  const [excluded, setExcluded] = useState<Set<ReviewTrade>>(new Set());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function parse(file: File) {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setError("");
    setBusy(true);
    setResult(undefined);
    setExcluded(new Set());
    setImage("");
    try {
      const data = await imageData(file);
      if (controller.signal.aborted) return;
      setImage(URL.createObjectURL(data));
      const response = await accountApi.reviewTrades(data, controller.signal);
      if (!controller.signal.aborted) setResult(response);
    } catch (err) {
      if (controller.signal.aborted) return;
      if (err instanceof AccountApiError) setError(err.status === 429 ? "识别过于频繁，请稍后重试" : err.message);
      else if (err instanceof DOMException && err.name === "AbortError") setError("识别超时，请重试");
      else setError(err instanceof Error && !(err instanceof DOMException || err instanceof TypeError)
        ? err.message : "读取截图失败，请检查图片或网络后重试");
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  useEffect(() => () => { if (image) URL.revokeObjectURL(image); }, [image]);

  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    const paste = (event: ClipboardEvent) => {
      event.preventDefault();
      const file = Array.from(event.clipboardData?.files ?? []).find((item) => item.type.startsWith("image/"));
      if (file) void parse(file);
      else setError("剪贴板中没有图片，请复制交割截图后粘贴");
    };
    document.addEventListener("paste", paste);
    return () => {
      document.removeEventListener("paste", paste);
      pending.current?.abort();
      node.close();
    };
  }, []);

  const rows = result?.trades ?? [];
  const selected = rows.filter((row) => available.includes(row.symbol) && !excluded.has(row));
  const symbols = symbolsOf(selected);
  const target = symbols.includes(choice) ? choice : symbols[0];
  const unavailable = rows.length - rows.filter((row) => available.includes(row.symbol)).length;

  return <dialog className="review-dialog" aria-labelledby="review-title" ref={dialog} onCancel={onClose}
    onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section>
      <header>
        <History size={18} /><h2 id="review-title">数据回看</h2>
        <button type="button" className="review-close" aria-label="关闭弹窗" onClick={onClose}><X size={18} /></button>
      </header>
      <div className="review-body">
        <input hidden type="file" ref={input} accept="image/png,image/jpeg,image/webp" onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void parse(file);
        }} />
        <button type="button" className={image || result ? "review-upload compact" : "review-upload"}
          onClick={() => input.current?.click()} onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => { event.preventDefault(); const file = event.dataTransfer.files[0]; if (file) void parse(file); }}>
          {image ? <img src={image} alt="交割截图预览" /> : <ClipboardPaste size={26} />}
          <span>{busy ? <><LoaderCircle size={15} className="spin" />千问 Flash 正在识别…</> :
            image || result ? "粘贴或选择新截图" : <>粘贴交割截图 <kbd>⌘ V</kbd> / <kbd>Ctrl V</kbd></>}</span>
          {!image && !result && !busy && <small>也可以拖入或点击选择图片</small>}
        </button>
        <p className="review-hint">粘贴或选择后自动发送至阿里云百炼千问 Flash。请先遮挡账号等敏感信息。</p>
        {error && <p role="alert">{error}</p>}
        {result && <>
          <div className="review-summary" role="status">
            <strong>识别结果 · {rows.length} 笔</strong><span>北京时间（UTC+8）</span>
          </div>
          <div className="review-grid">
            <table>
              <thead><tr>
                <th>交易对</th><th>方向</th><th>杠杆</th><th>开仓时间</th><th>开仓均价</th>
                <th>平仓时间</th><th>平仓均价</th><th>数量</th><th>已实现盈亏</th><th>收益率</th>
              </tr></thead>
              <tbody>{rows.map((row, i) => {
                const enabled = available.includes(row.symbol);
                return <tr key={i} className={enabled && !excluded.has(row) ? "" : "muted"}>
                  <td><label><input type="checkbox" disabled={!enabled} checked={enabled && !excluded.has(row)}
                    aria-label={`选择第 ${i + 1} 笔 ${row.symbol}`} onChange={() => {
                      const next = new Set(excluded);
                      if (next.has(row)) next.delete(row); else next.add(row);
                      setExcluded(next);
                    }} />{row.symbol}</label></td>
                  <td className={row.side}>{row.side === "long" ? "多头" : "空头"}</td>
                  <td>{row.leverage ? row.leverage + "×" : "—"}</td>
                  <td data-label="开仓">{reviewTime(row.openTime)}</td><td>{row.openPrice}</td>
                  <td data-label="平仓">{reviewTime(row.closeTime)}</td><td>{row.closePrice}</td>
                  <td data-label="数量">{row.quantity ?? "—"}</td>
                  <td className={profitClass(row.pnl)}>{row.pnl ? row.pnl + " U" : "—"}</td>
                  <td className={profitClass(row.roi)}>{row.roi ? row.roi + "%" : "—"}</td>
                </tr>;
              })}</tbody>
            </table>
          </div>
          <p className="review-hint">请核对识别结果，取消勾选有误的记录。图表按交易对分别显示。
            {result.skipped > 0 && ` 已跳过 ${result.skipped} 笔不完整或非 USDT 记录。`}
            {unavailable > 0 && ` 有 ${unavailable} 笔不在当前行情范围内。`}</p>
        </>}
      </div>
      <footer>
        {selected.length > 0 && <label>先看
          <select value={target} aria-label="先显示交易对" onChange={(event) => setChoice(event.target.value)}>
            {symbols.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>}
        <button type="button" className="review-cancel" onClick={onClose}>取消</button>
        <button type="button" className="review-apply" disabled={!target || busy}
          onClick={() => onShow({ trades: selected, skipped: 0 }, target)}>
          <ChartNoAxesCombined size={16} />显示在 K 线图上
        </button>
      </footer>
    </section>
  </dialog>;
}

function profitClass(value: string | null) {
  return Number(value) > 0 ? "long" : Number(value) < 0 ? "short" : "";
}

type BarProps = ReviewProps & {
  trades: ReviewTrade[];
  focus?: ReviewTrade;
  onLocate: (symbol: string, row?: ReviewTrade) => void;
  onClose: () => void;
  onOpen: () => void;
};

export function TradeReviewBar({ symbol, available, trades, focus, onLocate, onOpen, onClose }: BarProps) {
  const rows = trades.filter((row) => row.symbol === symbol);
  const symbols = symbolsOf(trades).filter((name) => available.includes(name));
  return <div className="review-bar" role="region" aria-label="数据回看任务">
    <button type="button" className="review-title" onClick={onOpen} title="查看交割记录"><History size={15} />数据回看</button>
    <div className="review-filters">
      <select aria-label="回看交易对" value={rows.length ? symbol : ""} onChange={(event) => onLocate(event.target.value)}>
        {!rows.length && <option value="" disabled>选择交易对</option>}
        {symbols.map((name) => <option key={name}>{name}</option>)}
      </select>
      {!!rows.length && <>
        <select aria-label="定位交割记录" value={focus ? rows.indexOf(focus) : -1}
          onChange={(event) => onLocate(symbol, rows[Number(event.target.value)])}>
          <option value={-1}>全部 {rows.length} 笔</option>
          {rows.map((row, i) => <option key={i} value={i}>
            {reviewTime(row.openTime).slice(5)} {row.side === "long" ? "多" : "空"} · {row.openPrice} → {row.closePrice}
          </option>)}
        </select>
        <button type="button" className="review-locate" title="重新定位" aria-label="重新定位" onClick={() => onLocate(symbol, focus)}><Crosshair size={15} /></button>
        <span className="review-key">● 开仓　◯ 平仓　<b>多头</b>　<b>空头</b></span>
      </>}
    </div>
    <button type="button" className="review-close" aria-label="关闭数据回看" title="关闭数据回看并移除标记" onClick={onClose}><X size={16} /></button>
  </div>;
}
