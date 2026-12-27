import { useState } from "react";
import { LockKeyhole } from "lucide-react";

type EquityOrderTab = "positions" | "orders" | "history";

export default function EquityOrdersPage({ onBackToMarket }: { onBackToMarket: () => void }) {
  const [tab, setTab] = useState<EquityOrderTab>("positions");

  return (
    <div className="pg-scroll">
      <div className="pg-wrap">
        <header className="pg-head">
          <h2>币安美股订单</h2>
          <span className="pg-scope-badge is-equity">币安美股 · 独立隔离</span>
          <div className="pg-tabs">
            <button type="button" className={tab === "positions" ? "active" : ""} onClick={() => setTab("positions")}>
              当前持仓
            </button>
            <button type="button" className={tab === "orders" ? "active" : ""} onClick={() => setTab("orders")}>
              委托订单
            </button>
            <button type="button" className={tab === "history" ? "active" : ""} onClick={() => setTab("history")}>
              历史仓位
            </button>
          </div>
        </header>

        <section className="pg-card equity-orders-card">
          <div className="equity-orders-status">
            <LockKeyhole size={18} aria-hidden="true" />
            <div>
              <strong>
                {tab === "positions" ? "暂无币安美股持仓" : tab === "orders" ? "暂无币安美股委托" : "暂无币安美股历史仓位"}
              </strong>
              <p>
                币安美股永续当前仅开放行情与信号观察，实盘交易与订单执行尚未开放。此订单视图与「币安数字」及「Bitget黄金」完全独立，不会混入其他板块的持仓或委托。
              </p>
            </div>
          </div>
          <div className="equity-orders-actions">
            <button type="button" className="order-action" onClick={onBackToMarket}>
              返回币安美股行情
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
