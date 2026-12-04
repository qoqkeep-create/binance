import { Bell, BellOff, Info } from "lucide-react";

export interface SignalNotificationActions {
  enabled: boolean;
  pending: boolean;
  showRule: () => void;
  toggle: () => void;
}

export default function SignalNotificationButtons({ enabled, pending, showRule, toggle }: SignalNotificationActions) {
  const label = enabled ? "关闭新信号浏览器通知" : "开启新信号浏览器通知";
  return <>
    <button type="button" className="signal-notification-button" aria-label="信号规则说明" aria-haspopup="dialog" title="信号规则说明" onClick={showRule}><Info aria-hidden="true" /></button>
    <button type="button" className="signal-notification-button" aria-pressed={enabled} aria-label={label} title={label} disabled={pending} onClick={toggle}>
      {enabled ? <Bell aria-hidden="true" /> : <BellOff aria-hidden="true" />}
    </button>
  </>;
}
