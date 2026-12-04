import { Bell, BellOff, Info } from "lucide-react";

export interface SignalNotificationActions {
  enabled: boolean;
  pending: boolean;
  showGrades: () => void;
  toggle: () => void;
}

export default function SignalNotificationButtons({ enabled, pending, showGrades, toggle }: SignalNotificationActions) {
  const label = enabled ? "关闭新信号浏览器通知" : "开启新信号浏览器通知";
  return <>
    <button type="button" className="signal-notification-button" aria-label="信号评级说明" aria-haspopup="dialog" title="信号评级说明" onClick={showGrades}><Info aria-hidden="true" /></button>
    <button type="button" className="signal-notification-button" aria-pressed={enabled} aria-label={label} title={label} disabled={pending} onClick={toggle}>
      {enabled ? <Bell aria-hidden="true" /> : <BellOff aria-hidden="true" />}
    </button>
  </>;
}
