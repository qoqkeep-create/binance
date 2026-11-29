import type { Candle } from "./binance";

// ==================== 缠论算法（Pine chanlun_professional 移植） ====================
// 递归：K线→(包含处理→分型→笔)；笔→线段→走势→大走势 复用同一套 f_calcXD
// 默认参数对齐 Pine 默认值：minBiGap=5 / minBiGapR=5 / modelXD=modelZS=true / MACD 12,26,9

interface Seg { dir: number; ph: number; pl: number; sIdx: number; eIdx: number; nextIdx: number }
interface Cand { dir: number; ph: number; pl: number; eIdx: number; nextIdx: number; lastVal: number; lastIdx: number; secVal: number }
interface Zhsu { up: number; lo: number; sIdx: number; eIdx: number; zdir: number; hasLeave: boolean; leaveIdx: number; leaveVal: number }

export interface ChanlunLine { fromTime: number; toTime: number; y1: number; y2: number; kind: "bi" | "xd" | "zs" | "dz" }
export interface ChanlunBox { fromTime: number; toTime: number; up: number; lo: number; kind: "zhsu" | "zhsuD" }
export interface ChanlunLabel { time: number; price: number; text: string; color: string; bg: string; size: "small" | "normal"; place: "above" | "below" | "center" }
export interface ChanlunModel { lines: ChanlunLine[]; boxes: ChanlunBox[]; labels: ChanlunLabel[] }

export const EMPTY_CHANLUN: ChanlunModel = { lines: [], boxes: [], labels: [] };

export interface ChanlunOptions {
  minBiGap?: number;
  minBiGapR?: number;
  modelXD?: boolean;
  modelZS?: boolean;
  macdFast?: number;
  macdSlow?: number;
  macdSignal?: number;
}

const DEFAULT_OPTIONS: Required<ChanlunOptions> = {
  minBiGap: 5,
  minBiGapR: 5,
  modelXD: true,
  modelZS: true,
  macdFast: 12,
  macdSlow: 26,
  macdSignal: 9,
};

// ---------- 数组小工具（对齐 Pine f_lastF/f_lastI/f_idxOk/f_popSeg） ----------
function lastOf<T>(arr: T[]): T | null {
  return arr.length ? arr[arr.length - 1] : null;
}
function popIfAny<T>(arr: T[]): void {
  if (arr.length > 0) arr.pop();
}
function idxOk(idx: number, n: number): boolean {
  return !Number.isNaN(idx) && idx >= 0 && idx < n;
}
// 全局极值：前 _upto+1 条笔
function gMinLow(bs: Seg[], upto: number): number | null {
  let m: number | null = null;
  const last = Math.min(upto, bs.length - 1);
  if (last >= 0) {
    for (let k = 0; k <= last; k++) m = m === null ? bs[k].pl : Math.min(m, bs[k].pl);
  }
  return m;
}
function gMaxHigh(bs: Seg[], upto: number): number | null {
  let m: number | null = null;
  const last = Math.min(upto, bs.length - 1);
  if (last >= 0) {
    for (let k = 0; k <= last; k++) m = m === null ? bs[k].ph : Math.max(m, bs[k].ph);
  }
  return m;
}
function qMaxHigh(bs: Seg[], t0: number, t1: number): number | null {
  let m: number | null = null;
  for (const b of bs) {
    if (b.sIdx >= t0 && b.eIdx <= t1) m = m === null ? b.ph : Math.max(m, b.ph);
  }
  return m;
}
function qMinLow(bs: Seg[], t0: number, t1: number): number | null {
  let m: number | null = null;
  for (const b of bs) {
    if (b.sIdx >= t0 && b.eIdx <= t1) m = m === null ? b.pl : Math.min(m, b.pl);
  }
  return m;
}
function qFirstSge(bs: Seg[], x: number): number {
  let idx = -1;
  for (let k = 0; k < bs.length; k++) {
    if (bs[k].sIdx >= x) { idx = k; break; }
  }
  return idx;
}
function qFirstSgeEle(bs: Seg[], a: number, b: number): number {
  let idx = -1;
  for (let k = 0; k < bs.length; k++) {
    const x = bs[k];
    if (x.sIdx >= a && x.eIdx <= b) { idx = k; break; }
  }
  return idx;
}
function findLow(bs: Seg[], v: number, dir: number): number {
  let idx = -1;
  for (let k = 0; k < bs.length; k++) {
    const b = bs[k];
    if (b.dir === dir && b.pl === v) { idx = k; break; }
  }
  return idx;
}
function findHigh(bs: Seg[], v: number, dir: number): number {
  let idx = -1;
  for (let k = 0; k < bs.length; k++) {
    const b = bs[k];
    if (b.dir === dir && b.ph === v) { idx = k; break; }
  }
  return idx;
}
function xd2High(bs: Seg[], afterSIdx: number, eIdx: number): number {
  let bv: number | null = null;
  let bi = -1;
  for (let k = 0; k < bs.length; k++) {
    const b = bs[k];
    if (b.sIdx > afterSIdx && b.eIdx <= eIdx && b.dir > 0) {
      let newh = true;
      if (k - 2 >= 0) newh = b.ph > bs[k - 2].ph;
      else newh = false;
      if (newh && (bv === null || b.ph > bv)) { bv = b.ph; bi = k; }
    }
  }
  return bi;
}
function xd2Low(bs: Seg[], afterSIdx: number, eIdx: number): number {
  let bv: number | null = null;
  let bi = -1;
  for (let k = 0; k < bs.length; k++) {
    const b = bs[k];
    if (b.sIdx > afterSIdx && b.eIdx <= eIdx && b.dir < 0) {
      let newl = true;
      if (k - 2 >= 0) newl = b.pl < bs[k - 2].pl;
      else newl = false;
      if (newl && (bv === null || b.pl < bv)) { bv = b.pl; bi = k; }
    }
  }
  return bi;
}
function pickByHigh(bs: Seg[], afterSIdx: number, v: number, dirSign: number): number {
  let idx = -1;
  for (let k = 0; k < bs.length; k++) {
    const b = bs[k];
    const dok = dirSign > 0 ? b.dir > 0 : b.dir < 0;
    if (b.sIdx > afterSIdx && b.ph === v && dok) { idx = k; break; }
  }
  return idx;
}
function pickByLow(bs: Seg[], afterSIdx: number, v: number, dirSign: number): number {
  let idx = -1;
  for (let k = 0; k < bs.length; k++) {
    const b = bs[k];
    const dok = dirSign > 0 ? b.dir > 0 : b.dir < 0;
    if (b.sIdx > afterSIdx && b.pl === v && dok) { idx = k; break; }
  }
  return idx;
}

// ---------- 特征序列包含处理 + 找分型（对齐 Pine f_tzxl） ----------
function fTzxl(bs: Seg[], sIdx: number, eIdx: number, collectDir: number, mergeUp: boolean, fxTop: boolean): boolean {
  const mHi: number[] = [];
  const mLo: number[] = [];
  for (const b of bs) {
    const dok = collectDir < 0 ? b.dir < 0 : b.dir > 0;
    if (b.sIdx >= sIdx && b.eIdx <= eIdx && dok) {
      const h3 = b.ph;
      const l3 = b.pl;
      if (mHi.length === 0) {
        mHi.push(h3);
        mLo.push(l3);
      } else {
        const h2 = mHi[mHi.length - 1];
        const l2 = mLo[mLo.length - 1];
        const contain = (h2 >= h3 && l2 <= l3) || (h2 <= h3 && l2 >= l3);
        if (contain) {
          const nh = mergeUp ? Math.max(h2, h3) : Math.min(h2, h3);
          const nl = mergeUp ? Math.max(l2, l3) : Math.min(l2, l3);
          mHi[mHi.length - 1] = nh;
          mLo[mLo.length - 1] = nl;
          if (mHi.length >= 2) {
            const ph1 = mHi[mHi.length - 1];
            const pl1 = mLo[mLo.length - 1];
            const ph2 = mHi[mHi.length - 2];
            const pl2 = mLo[mLo.length - 2];
            const c2 = (ph2 >= ph1 && pl2 <= pl1) || (ph2 <= ph1 && pl2 >= pl1);
            if (c2) {
              const mh = mergeUp ? Math.max(ph1, ph2) : Math.min(ph1, ph2);
              const mll = mergeUp ? Math.max(pl1, pl2) : Math.min(pl1, pl2);
              mHi.pop();
              mLo.pop();
              mHi[mHi.length - 1] = mh;
              mLo[mLo.length - 1] = mll;
            }
          }
        } else {
          mHi.push(h3);
          mLo.push(l3);
        }
      }
    }
  }
  let found = false;
  const mn = mHi.length;
  if (mn >= 3) {
    for (let c = 1; c <= mn - 2; c++) {
      const h0 = mHi[c - 1], h1 = mHi[c], h2 = mHi[c + 1];
      const l0 = mLo[c - 1], l1 = mLo[c], l2 = mLo[c + 1];
      if (fxTop) {
        if (h0 < h1 && h2 < h1 && l0 < l1 && l2 < l1) { found = true; break; }
      } else if (h0 > h1 && h2 > h1 && l0 > l1 && l2 > l1) {
        found = true;
        break;
      }
    }
  }
  return found;
}

// ---------- B.2.b 一般情况（bi1 向上，对齐 Pine f_generalUp） ----------
function generalUp(xd: Seg[], bs: Seg[], dingFX: Cand[], diFX: Cand[], i: number, bi1: Seg, bi2: Seg, bi3: Seg, n: number, model: boolean): void {
  const last = xd[xd.length - 1];
  const nb = bs[i + 1];
  let handled = false;
  if (model && xd.length > 2 && last.dir > 0 && last.ph === bi1.ph && bi2.pl < bi3.pl) {
    const lastf3 = xd[xd.length - 3];
    const lastf2 = xd[xd.length - 2];
    if (bi2.pl < lastf2.pl && bi2.ph <= bi1.ph && bi2.pl <= bi3.pl) {
      if (last.ph > lastf3.ph || Math.abs(bi1.ph - bi2.pl) > 0) {
        xd.push({ dir: -1, ph: nb.ph, pl: bi2.pl, sIdx: nb.sIdx, eIdx: nb.eIdx, nextIdx: bi2.eIdx });
      }
    }
  }
  if (bi2.pl <= bi1.pl && bi2.pl <= bi3.pl) {
    if (last.dir === -1) {
      if (dingFX.length === 0) {
        if (diFX.length > 0) {
          if (bi2.ph >= Math.min(bi1.pl, diFX[diFX.length - 1].pl)) {
            if (bi2.pl < diFX[diFX.length - 1].pl) {
              diFX.length = 0;
              popIfAny(xd);
              xd.push({ dir: -1, ph: last.ph, pl: bi2.pl, sIdx: last.sIdx, eIdx: nb.eIdx, nextIdx: bi2.eIdx });
              handled = true;
            }
          }
          if (!handled && bi2.ph < Math.min(bi1.pl, diFX[diFX.length - 1].pl)) {
            const fx = mkDiFX(bs, bi1, bi2, bi3, i, n);
            if (fx !== null && fx.pl < diFX[diFX.length - 1].pl) {
              diFX.length = 0;
              diFX.push(fx);
              handled = true;
            }
          }
        }
        if (!handled && diFX.length === 0) {
          if (bi2.ph >= Math.min(bi1.pl, last.pl)) {
            if (bi2.pl < last.pl) {
              popIfAny(xd);
              xd.push({ dir: -1, ph: last.ph, pl: bi2.pl, sIdx: last.sIdx, eIdx: nb.eIdx, nextIdx: bi2.eIdx });
            }
          }
          if (bi2.ph < Math.min(bi1.pl, last.pl)) {
            const fx = mkDiFX(bs, bi1, bi2, bi3, i, n);
            if (fx !== null) diFX.push(fx);
          }
        }
      }
      if (dingFX.length > 0 && bi2.pl < last.pl) {
        if (diFX.length === 0) {
          const pre = qMinLow(bs, dingFX[dingFX.length - 1].eIdx, bi2.sIdx);
          const prev = pre === null ? 1e18 : pre;
          if (bi2.ph >= Math.min(bi1.pl, prev)) {
            if (bi1.ph <= dingFX[dingFX.length - 1].ph) confirmB2a(xd, bs, dingFX, bi2, -1);
          }
          if (pre !== null && bi2.ph < Math.min(bi1.pl, pre)) {
            const g = dingFX[dingFX.length - 1];
            const s1 = qFirstSge(bs, last.eIdx);
            const s1idx = s1 >= 0 ? bs[s1].sIdx : last.sIdx;
            const nxk = qFirstSge(bs, g.eIdx);
            const nxv = nxk >= 0 ? bs[nxk].eIdx : g.eIdx;
            const xd1: Seg = { dir: 1, ph: g.ph, pl: last.pl, sIdx: s1idx, eIdx: g.eIdx, nextIdx: nxv };
            const fx = mkDiFX(bs, bi1, bi2, bi3, i, n);
            dingFX.length = 0;
            xd.push(xd1);
            if (fx !== null) diFX.push(fx);
          }
        }
      }
    } else if (last.dir === 1) {
      if (bi2.pl < last.ph && bi2.sIdx !== last.nextIdx) {
        if (dingFX.length === 0) {
          if (diFX.length > 0) {
            if (bi2.ph >= Math.min(bi1.pl, diFX[diFX.length - 1].pl)) {
              if (bi2.pl < diFX[diFX.length - 1].pl) {
                const s0 = qFirstSgeEle(bs, last.eIdx, nb.eIdx);
                const s0idx = s0 >= 0 ? bs[s0].sIdx : last.sIdx;
                diFX.length = 0;
                xd.push({ dir: -1, ph: last.ph, pl: bi2.pl, sIdx: s0idx, eIdx: nb.eIdx, nextIdx: bi2.eIdx });
                handled = true;
              }
            }
            if (!handled && bi2.ph < Math.min(bi1.pl, diFX[diFX.length - 1].pl)) {
              const fx = mkDiFX(bs, bi1, bi2, bi3, i, n);
              if (fx !== null && fx.pl < diFX[diFX.length - 1].pl) {
                diFX.length = 0;
                diFX.push(fx);
                handled = true;
              }
            }
          }
          if (!handled && diFX.length === 0) {
            const pre = qMinLow(bs, last.eIdx, bi2.sIdx);
            const prev = pre === null ? 1e18 : pre;
            if (bi2.ph >= Math.min(bi1.pl, prev)) {
              if (bi1.ph <= last.ph) {
                const s0 = qFirstSgeEle(bs, last.eIdx, nb.eIdx);
                const s0idx = s0 >= 0 ? bs[s0].sIdx : last.sIdx;
                xd.push({ dir: -1, ph: last.ph, pl: bi2.pl, sIdx: s0idx, eIdx: nb.eIdx, nextIdx: bi2.eIdx });
              }
            }
            if (pre !== null && bi2.ph < Math.min(bi1.pl, pre)) {
              const fx = mkDiFX(bs, bi1, bi2, bi3, i, n);
              if (fx !== null && diFX.length === 0) diFX.push(fx);
            }
          }
        }
        if (dingFX.length > 0 && bi2.pl < last.pl) {
          if (diFX.length === 0) {
            const pre = qMinLow(bs, dingFX[dingFX.length - 1].eIdx, bi2.sIdx);
            const prev = pre === null ? 1e18 : pre;
            if (bi2.ph >= Math.min(bi1.pl, prev)) {
              if (bi1.ph <= dingFX[dingFX.length - 1].ph) confirmB2a(xd, bs, dingFX, bi2, 1);
            }
            if (pre !== null && bi2.ph < Math.min(bi1.pl, pre)) {
              const g = dingFX[dingFX.length - 1];
              const s1 = qFirstSge(bs, last.eIdx);
              const s1idx = s1 >= 0 ? bs[s1].sIdx : last.sIdx;
              const nxk = qFirstSge(bs, g.eIdx);
              const nxv = nxk >= 0 ? bs[nxk].eIdx : g.eIdx;
              const xd1: Seg = { dir: 1, ph: g.ph, pl: last.pl, sIdx: s1idx, eIdx: g.eIdx, nextIdx: nxv };
              const fx = mkDiFX(bs, bi1, bi2, bi3, i, n);
              dingFX.length = 0;
              popIfAny(xd);
              xd.push(xd1);
              if (fx !== null) diFX.push(fx);
            }
          }
        }
      }
    }
  }
}

// ---------- 核心：笔→线段（对齐 Pine f_calcXD） ----------
function calcXD(bs: Seg[], model: boolean): Seg[] {
  const xd: Seg[] = [];
  const dingFX: Cand[] = [];
  const diFX: Cand[] = [];
  const n = bs.length;
  if (n >= 5) {
    for (let i = 0; i <= n - 5; i++) {
      const bi1 = bs[i];
      const bi2 = bs[i + 2];
      const bi3 = bs[i + 4];
      if (xd.length > 0) {
        const last = xd[xd.length - 1];
        if (bi1.dir === -1) {
          if (diFX.length > 0 && bi1.pl > bi2.pl && bi1.sIdx !== diFX[diFX.length - 1].lastIdx) {
            if (last.dir === 1) {
              const fist = diFX[diFX.length - 1].secVal;
              const hp = qMaxHigh(bs, diFX[diFX.length - 1].eIdx, bi2.eIdx);
              const huibu = hp !== null && hp >= fist;
              if (fTzxl(bs, diFX[diFX.length - 1].eIdx, bi2.eIdx, -1, huibu, true)) confirmB1a(xd, bs, diFX, bi2, 1);
            } else if (last.dir === -1) {
              const fist = Math.max(diFX[diFX.length - 1].secVal, last.pl);
              const hp = qMaxHigh(bs, diFX[diFX.length - 1].eIdx, bi2.eIdx);
              const huibu = hp !== null && hp >= fist;
              if (fTzxl(bs, diFX[diFX.length - 1].eIdx, bi2.eIdx, -1, huibu, true)) confirmB1a(xd, bs, diFX, bi2, -1);
            }
          } else {
            generalDown(xd, bs, dingFX, diFX, i, bi1, bi2, bi3, n, model);
          }
        } else if (bi1.dir === 1) {
          if (dingFX.length > 0 && bi1.ph < bi2.ph && bi1.sIdx > dingFX[dingFX.length - 1].lastIdx) {
            if (last.dir === -1) {
              const fist = dingFX[dingFX.length - 1].secVal;
              const lp = qMinLow(bs, dingFX[dingFX.length - 1].eIdx, bi2.eIdx);
              const huibu = lp !== null && lp <= fist;
              if (fTzxl(bs, dingFX[dingFX.length - 1].eIdx, bi2.eIdx, 1, !huibu, false)) confirmB2a(xd, bs, dingFX, bi2, -1);
            } else if (last.dir === 1) {
              const fist = Math.min(dingFX[dingFX.length - 1].secVal, last.ph);
              const lp = qMinLow(bs, dingFX[dingFX.length - 1].eIdx, bi2.eIdx);
              const huibu = lp !== null && lp <= fist;
              if (fTzxl(bs, dingFX[dingFX.length - 1].eIdx, bi2.eIdx, 1, !huibu, false)) confirmB2a(xd, bs, dingFX, bi2, 1);
            }
          } else {
            generalUp(xd, bs, dingFX, diFX, i, bi1, bi2, bi3, n, model);
          }
        }
      } else {
        if (bi1.dir === -1 && bi2.ph > bi1.ph && bi2.ph > bi3.ph) {
          const gl = gMinLow(bs, i);
          if (gl !== null && bi1.pl > gl) {
            const si = findLow(bs, gl, 1);
            const sidx = si >= 0 ? bs[si].sIdx : bi1.sIdx;
            const nb = bs[i + 1];
            xd.push({ dir: 1, ph: bi2.ph, pl: gl, sIdx: sidx, eIdx: nb.eIdx, nextIdx: bi2.eIdx });
          }
        }
        if (bi1.dir === 1 && bi2.pl < bi1.pl && bi2.pl < bi3.pl) {
          const gh = gMaxHigh(bs, i);
          if (gh !== null && bi1.ph < gh) {
            const si = findHigh(bs, gh, -1);
            const sidx = si >= 0 ? bs[si].sIdx : bi1.sIdx;
            const nb = bs[i + 1];
            xd.push({ dir: -1, ph: gh, pl: bi2.pl, sIdx: sidx, eIdx: nb.eIdx, nextIdx: bi2.eIdx });
          }
        }
      }
    }
  }
  return xd;
}

// ---------- DLbi_and_LSxd 后处理（对齐 Pine f_DLbi） ----------
function dlbi(XD: Seg[], bs: Seg[]): Seg[] {
  const out: Seg[] = [];
  const nx = XD.length;
  if (nx === 0) return out;
  for (const s of XD) out.push(s);
  const lastXD = XD[XD.length - 1];
  const lastdir = lastXD.dir;
  const lastS = lastXD.sIdx;
  const lastE = lastXD.eIdx;
  const lastLo = lastXD.pl;
  const lastHi = lastXD.ph;
  const DLlin: Seg[] = [];
  const lastXDbi: Seg[] = [];
  for (const b of bs) {
    if (b.sIdx >= lastE) DLlin.push(b);
    if (b.sIdx >= lastS && b.eIdx <= lastE) lastXDbi.push(b);
  }
  let tiao = 0;
  if (DLlin.length > 0) {
    let loMin: number | null = null;
    let hiMax: number | null = null;
    for (const b of DLlin) {
      loMin = loMin === null ? b.pl : Math.min(loMin, b.pl);
      hiMax = hiMax === null ? b.ph : Math.max(hiMax, b.ph);
    }
    if (lastdir < 0) {
      for (const b of DLlin) {
        if (b.dir === lastdir && b.pl === loMin && b.pl <= lastLo && b.ph <= lastHi) tiao = b.eIdx;
      }
    }
    if (lastdir > 0) {
      for (const b of DLlin) {
        if (b.dir === lastdir && b.ph === hiMax && b.ph >= lastHi && b.pl >= lastLo) tiao = b.eIdx;
      }
    }
  }
  const DLbiArr: Seg[] = [];
  if (tiao > 0) {
    for (const b of DLlin) {
      if (b.eIdx > tiao) DLbiArr.push(b);
      else if (b.eIdx <= tiao) DLbiArr.push(...lastXDbi);
    }
  } else {
    for (const b of DLlin) DLbiArr.push(b);
  }
  let e1 = 0;
  const dn = DLbiArr.length;
  if (lastdir > 0 && dn > 2) {
    let mn: number | null = null;
    for (let k = 2; k <= dn - 1; k++) mn = mn === null ? DLbiArr[k].pl : Math.min(mn, DLbiArr[k].pl);
    for (let k = 2; k <= dn - 1; k++) {
      const b = DLbiArr[k];
      if (b.dir < 0 && b.pl === mn && b.pl < DLbiArr[k - 2].pl) e1 = b.eIdx;
    }
  }
  if (lastdir < 0 && dn > 2) {
    let mx: number | null = null;
    for (let k = 2; k <= dn - 1; k++) mx = mx === null ? DLbiArr[k].ph : Math.max(mx, DLbiArr[k].ph);
    for (let k = 2; k <= dn - 1; k++) {
      const b = DLbiArr[k];
      if (b.dir > 0 && b.ph === mx && b.ph > DLbiArr[k - 2].ph) e1 = b.eIdx;
    }
  }
  const LSxd1bi: Seg[] = [];
  const Dlbi_r1: Seg[] = [];
  if (e1 > 0) {
    for (const b of DLbiArr) {
      if (b.eIdx <= e1) LSxd1bi.push(b);
    }
  }
  for (const b of DLbiArr) {
    if (b.eIdx > e1) Dlbi_r1.push(b);
  }
  let e2 = 0;
  const r1n = Dlbi_r1.length;
  if (r1n >= 3 && LSxd1bi.length > 0) {
    if (lastdir > 0) {
      let mx: number | null = null;
      for (let k = 2; k <= r1n - 1; k++) mx = mx === null ? Dlbi_r1[k].ph : Math.max(mx, Dlbi_r1[k].ph);
      for (let k = 2; k <= r1n - 1; k++) {
        const b = Dlbi_r1[k];
        if (b.dir === lastdir && b.ph === mx && b.ph > Dlbi_r1[k - 2].ph) e2 = b.eIdx;
      }
    } else {
      let mn: number | null = null;
      for (let k = 2; k <= r1n - 1; k++) mn = mn === null ? Dlbi_r1[k].pl : Math.min(mn, Dlbi_r1[k].pl);
      for (let k = 2; k <= r1n - 1; k++) {
        const b = Dlbi_r1[k];
        if (b.dir === lastdir && b.pl === mn && b.pl < Dlbi_r1[k - 2].pl) e2 = b.eIdx;
      }
    }
  }
  const LSxd2bi: Seg[] = [];
  const Dlbi_r2: Seg[] = [];
  if (e2 > 0) {
    for (const b of Dlbi_r1) {
      if (b.eIdx <= e2) LSxd2bi.push(b);
    }
  }
  for (const b of Dlbi_r1) {
    if (b.eIdx > e2) Dlbi_r2.push(b);
  }
  if (lastXDbi.length > 0) {
    const lb = lastXDbi[lastXDbi.length - 1];
    const fb = lastXDbi[0];
    if (lb.dir > 0) {
      popIfAny(out);
      out.push({ dir: 1, ph: lb.ph, pl: fb.pl, sIdx: fb.sIdx, eIdx: lb.eIdx, nextIdx: lb.eIdx });
    } else if (lb.dir < 0) {
      popIfAny(out);
      out.push({ dir: -1, ph: fb.ph, pl: lb.pl, sIdx: fb.sIdx, eIdx: lb.eIdx, nextIdx: lb.eIdx });
    }
  }
  if (LSxd1bi.length >= 3) {
    const lb = LSxd1bi[LSxd1bi.length - 1];
    const fb = LSxd1bi[0];
    const b3 = LSxd1bi[LSxd1bi.length - 3];
    if (lb.dir > 0 && lb.ph > b3.ph) out.push({ dir: 1, ph: lb.ph, pl: fb.pl, sIdx: fb.sIdx, eIdx: lb.eIdx, nextIdx: lb.eIdx });
    if (lb.dir < 0 && lb.pl < b3.pl) out.push({ dir: -1, ph: fb.ph, pl: lb.pl, sIdx: fb.sIdx, eIdx: lb.eIdx, nextIdx: lb.eIdx });
  }
  if (LSxd2bi.length >= 3) {
    const lb = LSxd2bi[LSxd2bi.length - 1];
    const fb = LSxd2bi[0];
    const b3 = LSxd2bi[LSxd2bi.length - 3];
    if (lb.dir > 0 && lb.ph > b3.ph) out.push({ dir: 1, ph: lb.ph, pl: fb.pl, sIdx: fb.sIdx, eIdx: lb.eIdx, nextIdx: lb.eIdx });
    if (lb.dir < 0 && lb.pl < b3.pl) out.push({ dir: -1, ph: fb.ph, pl: lb.pl, sIdx: fb.sIdx, eIdx: lb.eIdx, nextIdx: lb.eIdx });
  }
  if (Dlbi_r2.length >= 3) {
    const fb = Dlbi_r2[0];
    const lb = Dlbi_r2[Dlbi_r2.length - 1];
    const lb2 = Dlbi_r2[Dlbi_r2.length - 2];
    const b3 = Dlbi_r2[Dlbi_r2.length - 3];
    if (fb.dir > 0 && lb.ph > b3.ph) {
      if (lb.dir > 0) out.push({ dir: 1, ph: lb.ph, pl: fb.pl, sIdx: fb.sIdx, eIdx: lb.eIdx, nextIdx: lb.eIdx });
      else out.push({ dir: 1, ph: lb.ph, pl: fb.pl, sIdx: fb.sIdx, eIdx: lb2.eIdx, nextIdx: lb2.eIdx });
    }
    if (fb.dir < 0 && lb.pl < b3.pl) {
      if (lb.dir < 0) out.push({ dir: -1, ph: fb.ph, pl: lb.pl, sIdx: fb.sIdx, eIdx: lb.eIdx, nextIdx: lb.eIdx });
      else out.push({ dir: -1, ph: fb.ph, pl: lb.pl, sIdx: fb.sIdx, eIdx: lb2.eIdx, nextIdx: lb2.eIdx });
    }
  }
  if (out.length > 1) {
    for (let k = 1; k < out.length; k++) {
      const cur = out[k];
      const prv = out[k - 1];
      out[k] = { dir: cur.dir, ph: cur.ph, pl: cur.pl, sIdx: prv.eIdx, eIdx: cur.eIdx, nextIdx: cur.nextIdx };
    }
  }
  return out;
}

// ---------- 中枢识别（对齐 Pine f_zhongshu） ----------
function zhongshu(xds: Seg[], z: Seg, boxes: Zhsu[]): void {
  const sub: Seg[] = [];
  for (const s of xds) {
    if (s.sIdx >= z.sIdx && s.eIdx <= z.eIdx) sub.push(s);
  }
  const m = sub.length;
  if (m >= 5) {
    const zdir = z.dir;
    let startScan = 3;
    let found = 0;
    let stop = false;
    while (found < 4 && startScan <= m - 1 && !stop) {
      let gen = 0;
      let k = startScan;
      while (k <= m - 1 && gen === 0) {
        const bi = sub[k];
        const bi2 = sub[k - 2];
        if (zdir > 0) {
          if (bi.pl < bi2.ph && bi.dir < 0) gen = k;
        } else if (bi.ph > bi2.pl && bi.dir > 0) {
          gen = k;
        }
        k += 1;
      }
      if (gen === 0) {
        stop = true;
      } else {
        const g0 = sub[gen];
        const g2 = sub[gen - 2];
        const zUp = Math.min(g0.ph, g2.ph);
        const zLo = Math.max(g0.pl, g2.pl);
        let die = 0;
        let j = gen;
        while (j <= m - 1 && die === 0) {
          const bj = sub[j];
          if (zdir > 0) {
            if (bj.pl > zUp) die = j;
          } else if (bj.ph < zLo) {
            die = j;
          }
          j += 1;
        }
        const zsi = sub[gen - 2].sIdx;
        const zei = die > 0 ? sub[die].eIdx : sub[m - 1].eIdx;
        if (zUp > zLo) {
          let hasLv = die > 0;
          let lvIdx = 0;
          let lvVal: number | null = null;
          if (hasLv) {
            const ds = sub[die];
            if (zdir > 0) {
              lvVal = ds.pl;
              lvIdx = ds.dir > 0 ? ds.sIdx : ds.eIdx;
            } else {
              lvVal = ds.ph;
              lvIdx = ds.dir > 0 ? ds.eIdx : ds.sIdx;
            }
          }
          boxes.push({ up: zUp, lo: zLo, sIdx: zsi, eIdx: zei, zdir, hasLeave: hasLv, leaveIdx: lvIdx, leaveVal: lvVal ?? 0 });
          found += 1;
        }
        if (die > 0 && die + 2 <= m - 1) startScan = die + 2;
        else stop = true;
      }
    }
  }
}

// ---------- 走势级别背驰（对齐 Pine f_zsGenDie / f_beichiQS） ----------
function zsGenDie(bi: Seg[], s0: number, up: boolean): [number, number, number | null, number | null] {
  const m = bi.length;
  let gen = 0;
  let die = 0;
  let upV: number | null = null;
  let loV: number | null = null;
  let i = Math.max(s0, 2);
  while (i <= m - 1 && gen === 0) {
    const b = bi[i];
    const b2 = bi[i - 2];
    if (up) {
      if (b.pl < b2.ph && b.dir < 0) gen = i;
    } else if (b.ph > b2.pl && b.dir > 0) {
      gen = i;
    }
    i += 1;
  }
  if (gen > 0) {
    const g0 = bi[gen];
    const g2 = bi[gen - 2];
    upV = Math.min(g0.ph, g2.ph);
    loV = Math.max(g0.pl, g2.pl);
    let j = gen;
    while (j <= m - 1 && die === 0) {
      const bj = bi[j];
      if (up) {
        if (bj.pl > upV) die = j;
      } else if (bj.ph < loV) {
        die = j;
      }
      j += 1;
    }
  }
  return [gen, die, upV, loV];
}

// MACD 面积：对 [bA, bB] 区间累加 |hist|（对齐 Pine f_area，first 恒为 0）
function area(bA: number, bB: number, harr: number[]): number {
  let s = 0;
  let pa = Math.min(bA, bB);
  let pb = Math.max(bA, bB);
  const n = harr.length;
  pa = Math.max(pa, 0);
  pb = Math.min(pb, n - 1);
  if (pb >= pa && pa >= 0) {
    for (let k = pa; k <= pb; k++) s += Math.abs(harr[k]);
  }
  return s;
}
// MACD DIF 极差：max(dif)-min(dif)（对齐 Pine f_difRange）
function difRange(bA: number, bB: number, darr: number[]): number {
  let mx: number | null = null;
  let mn: number | null = null;
  let pa = Math.min(bA, bB);
  let pb = Math.max(bA, bB);
  const n = darr.length;
  pa = Math.max(pa, 0);
  pb = Math.min(pb, n - 1);
  if (pb >= pa && pa >= 0) {
    for (let k = pa; k <= pb; k++) {
      const v = darr[k];
      mx = mx === null ? v : Math.max(mx, v);
      mn = mn === null ? v : Math.min(mn, v);
    }
  }
  return mx === null || mn === null ? 0 : Math.abs(mx - mn);
}

// 计算最后一条走势的背驰（对齐 Pine f_beichiQS，mode=1/2/3）
interface BeichiResult {
  num: number;
  bcSt: number;
  LPf1: number; LPf3: number; LSf1: number; LSf3: number; LMf1: number; LMf3: number;
  LPlkd: number; LPjrd: number; LSlkd: number; LSjrd: number; LMlkd: number; LMlkddb: number; LMjrd: number;
}
function beichiQS(z: Seg, subSegs: Seg[], mode: number, harr: number[], darr: number[]): BeichiResult {
  const bi: Seg[] = [];
  for (const s of subSegs) {
    if (s.sIdx >= z.sIdx && s.eIdx <= z.eIdx) bi.push(s);
  }
  const m = bi.length;
  const up = z.dir > 0;
  let num = -2.0;
  let LPf1 = 0.0, LPf3 = 0.0, LSf1 = 0.0, LSf3 = 0.0, LMf1 = 0.0, LMf3 = 0.0;
  let LPlkd = 0.0, LPjrd = 0.0, LSlkd = 0.0, LSjrd = 0.0, LMlkd = 0.0, LMlkddb = 0.0, LMjrd = 0.0;
  if (m >= 1) {
    const f1 = bi[m - 1];
    LPf1 = area(f1.sIdx, f1.eIdx, harr);
    LSf1 = f1.ph - f1.pl;
    LMf1 = difRange(f1.sIdx, f1.eIdx, darr);
  }
  if (m >= 3) {
    const f3 = bi[m - 3];
    LPf3 = area(f3.sIdx, f3.eIdx, harr);
    LSf3 = f3.ph - f3.pl;
    LMf3 = difRange(f3.sIdx, f3.eIdx, darr);
  }
  if (m < 3) num = -2.0;
  else if (m === 3 || m === 4) num = -1.0;
  let jrdS = -1, jrdE = -1, lkdS = -1, lkdE = -1, dbS = -1, dbE = -1;
  let jrdHi = 0.0, jrdLo = 0.0, lkdHi = 0.0, lkdLo = 0.0, dbHi = 0.0, dbLo = 0.0;
  if (m >= 5) {
    const [g1, d1, u1, l1] = zsGenDie(bi, 3, up);
    let g2 = 0, d2 = 0, g3 = 0, d3 = 0, g4 = 0, d4 = 0;
    if (d1 > 0 && d1 + 2 <= m - 1) {
      const [gg2, dd2] = zsGenDie(bi, d1 + 2, up);
      g2 = gg2; d2 = dd2;
    }
    if (d2 > 0 && d2 + 2 <= m - 1) {
      const [gg3, dd3] = zsGenDie(bi, d2 + 2, up);
      g3 = gg3; d3 = dd3;
    }
    if (d3 > 0 && d3 + 2 <= m - 1) {
      const [gg4, dd4] = zsGenDie(bi, d3 + 2, up);
      g4 = gg4; d4 = dd4;
    }
    const bl = bi[m - 1];
    const b3 = bi[m - 3];
    if (g1 === 0) {
      num = 0.0;
    } else if (g1 > 0 && g2 === 0 && d1 === 0 && idxOk(g1 - 3, m)) {
      num = 1.0;
      const j0 = bi[0];
      const je = bi[g1 - 3];
      jrdS = j0.sIdx; jrdE = je.eIdx;
      jrdHi = up ? je.ph : j0.ph; jrdLo = up ? j0.pl : je.pl;
      lkdS = bl.sIdx; lkdE = bl.eIdx; lkdHi = bl.ph; lkdLo = bl.pl;
      dbS = b3.sIdx; dbE = b3.eIdx; dbHi = b3.ph; dbLo = b3.pl;
    } else if (g1 > 0 && g2 === 0 && d1 > 0 && idxOk(g1 - 3, m) && idxOk(d1 - 1, m) && idxOk(d1 - 3, m)) {
      num = 2.1;
      const j0 = bi[0];
      const je = bi[g1 - 3];
      jrdS = j0.sIdx; jrdE = je.eIdx;
      jrdHi = up ? je.ph : j0.ph; jrdLo = up ? j0.pl : je.pl;
      const ks = bi[d1 - 1];
      lkdS = ks.sIdx; lkdE = bl.eIdx;
      lkdHi = up ? bl.ph : ks.ph; lkdLo = up ? ks.pl : bl.pl;
      const dd = bi[d1 - 3];
      dbS = dd.sIdx; dbE = dd.eIdx; dbHi = dd.ph; dbLo = dd.pl;
    } else if (g2 > 0 && g3 === 0 && d2 === 0 && idxOk(d1 - 1, m) && idxOk(g2 - 3, m)) {
      num = 2.2;
      const js = bi[d1 - 1];
      const je = bi[g2 - 3];
      jrdS = js.sIdx; jrdE = je.eIdx;
      jrdHi = up ? je.ph : js.ph; jrdLo = up ? js.pl : je.pl;
      lkdS = bl.sIdx; lkdE = bl.eIdx; lkdHi = bl.ph; lkdLo = bl.pl;
      dbS = b3.sIdx; dbE = b3.eIdx; dbHi = b3.ph; dbLo = b3.pl;
    } else if (g2 > 0 && g3 === 0 && d2 > 0 && idxOk(d1 - 1, m) && idxOk(g2 - 3, m) && idxOk(d2 - 1, m) && idxOk(d2 - 3, m)) {
      num = 3.1;
      const js = bi[d1 - 1];
      const je = bi[g2 - 3];
      jrdS = js.sIdx; jrdE = je.eIdx;
      jrdHi = up ? je.ph : js.ph; jrdLo = up ? js.pl : je.pl;
      const ks = bi[d2 - 1];
      lkdS = ks.sIdx; lkdE = bl.eIdx;
      lkdHi = up ? bl.ph : ks.ph; lkdLo = up ? ks.pl : bl.pl;
      const dd = bi[d2 - 3];
      dbS = dd.sIdx; dbE = dd.eIdx; dbHi = dd.ph; dbLo = dd.pl;
    } else if (g3 > 0 && g4 === 0 && d3 === 0 && idxOk(d2 - 1, m) && idxOk(g3 - 3, m)) {
      num = 3.2;
      const js = bi[d2 - 1];
      const je = bi[g3 - 3];
      jrdS = js.sIdx; jrdE = je.eIdx;
      jrdHi = up ? je.ph : js.ph; jrdLo = up ? js.pl : je.pl;
      lkdS = bl.sIdx; lkdE = bl.eIdx; lkdHi = bl.ph; lkdLo = bl.pl;
      dbS = b3.sIdx; dbE = b3.eIdx; dbHi = b3.ph; dbLo = b3.pl;
    } else if (g3 > 0 && g4 === 0 && d3 > 0 && idxOk(d2 - 1, m) && idxOk(g3 - 3, m) && idxOk(d3 - 1, m) && idxOk(d3 - 3, m)) {
      num = 4.1;
      const js = bi[d2 - 1];
      const je = bi[g3 - 3];
      jrdS = js.sIdx; jrdE = je.eIdx;
      jrdHi = up ? je.ph : js.ph; jrdLo = up ? js.pl : je.pl;
      const ks = bi[d3 - 1];
      lkdS = ks.sIdx; lkdE = bl.eIdx;
      lkdHi = up ? bl.ph : ks.ph; lkdLo = up ? ks.pl : bl.pl;
      const dd = bi[d3 - 3];
      dbS = dd.sIdx; dbE = dd.eIdx; dbHi = dd.ph; dbLo = dd.pl;
    } else if (g4 > 0 && idxOk(d3 - 1, m) && idxOk(g4 - 3, m)) {
      num = 4.2;
      const js = bi[d3 - 1];
      const je = bi[g4 - 3];
      jrdS = js.sIdx; jrdE = je.eIdx;
      jrdHi = up ? je.ph : js.ph; jrdLo = up ? js.pl : je.pl;
      lkdS = bl.sIdx; lkdE = bl.eIdx; lkdHi = bl.ph; lkdLo = bl.pl;
      dbS = b3.sIdx; dbE = b3.eIdx; dbHi = b3.ph; dbLo = b3.pl;
    }
  }
  if (lkdS >= 0) {
    LPlkd = area(lkdS, lkdE, harr);
    LSlkd = lkdHi - lkdLo;
    LMlkd = difRange(lkdS, lkdE, darr);
  }
  if (jrdS >= 0) {
    LPjrd = area(jrdS, jrdE, harr);
    LSjrd = jrdHi - jrdLo;
    LMjrd = difRange(jrdS, jrdE, darr);
  }
  if (dbS >= 0) LMlkddb = difRange(dbS, dbE, darr);
  const mF1 = mode === 1 ? LPf1 : mode === 2 ? LSf1 : LMf1;
  const mF3 = mode === 1 ? LPf3 : mode === 2 ? LSf3 : LMf3;
  const mLkd = mode === 1 ? LPlkd : mode === 2 ? LSlkd : LMlkd;
  const mJrd = mode === 1 ? LPjrd : mode === 2 ? LSjrd : LMjrd;
  let bcSt = 0;
  if (num === -2.0) bcSt = 0;
  else if (num === -1.0 || num === 0.0) bcSt = mF1 < mF3 ? 1 : 0;
  else if (num === 1.0) bcSt = mLkd < mJrd ? 1 : 0;
  else if (num === 2.1) bcSt = (mLkd < mJrd && mF1 < mF3) ? 1 : (mLkd >= mJrd && mF1 < mF3) ? 2 : 0;
  else if (num === 2.2) bcSt = mLkd < mJrd ? 1 : 0;
  else if (num === 3.1) bcSt = (mLkd < mJrd && mF1 < mF3) ? 1 : (mLkd >= mJrd && mF1 < mF3) ? 2 : 0;
  else if (num === 3.2) bcSt = mLkd < mJrd ? 1 : 0;
  else if (num === 4.1) bcSt = (mLkd < mJrd && mF1 < mF3) ? 1 : (mLkd >= mJrd && mF1 < mF3) ? 2 : 0;
  else if (num === 4.2) bcSt = mLkd < mJrd ? 1 : 0;
  return { num, bcSt, LPf1, LPf3, LSf1, LSf3, LMf1, LMf3, LPlkd, LPjrd, LSlkd, LSjrd, LMlkd, LMlkddb, LMjrd };
}

// ---------- MACD（对齐 Pine ta.macd，hist=2×(DIF−DEA) 中国惯例） ----------
function macdArrays(closes: number[], fast: number, slow: number, signal: number): { dif: number[]; hist: number[] } {
  const n = closes.length;
  const dif: number[] = new Array(n).fill(0);
  const hist: number[] = new Array(n).fill(0);
  const emaFast: number[] = new Array(n).fill(0);
  const emaSlow: number[] = new Array(n).fill(0);
  const alphaFast = 2 / (fast + 1);
  const alphaSlow = 2 / (slow + 1);
  let ef = closes[0] ?? 0;
  let es = closes[0] ?? 0;
  for (let k = 0; k < n; k++) {
    if (k === 0) {
      ef = closes[0];
      es = closes[0];
    } else {
      ef += alphaFast * (closes[k] - ef);
      es += alphaSlow * (closes[k] - es);
    }
    emaFast[k] = ef;
    emaSlow[k] = es;
    dif[k] = ef - es;
  }
  const alphaSig = 2 / (signal + 1);
  let dea = 0;
  let deaReady = false;
  for (let k = 0; k < n; k++) {
    if (!deaReady) {
      dea = dif[0];
      deaReady = true;
    } else {
      dea += alphaSig * (dif[k] - dea);
    }
    hist[k] = 2 * (dif[k] - dea);
  }
  return { dif, hist };
}

// ---------- 买卖点（对齐 Pine f_bspAllowed / f_bsp） ----------
function bspAllowed(z: Seg, dzSegs: Seg[], onlySameDir: boolean, isBuy: boolean): boolean {
  let ok = true;
  if (onlySameDir) {
    let matched = false;
    for (const dz of dzSegs) {
      if (z.sIdx >= dz.sIdx && z.eIdx <= dz.eIdx) {
        matched = true;
        ok = dz.dir > 0 ? isBuy : !isBuy;
        break;
      }
    }
    if (!matched) ok = true;
  }
  return ok;
}

const BSP_COLORS = {
  buy1Bg: "rgba(22,163,74,0.88)",
  sell1Bg: "rgba(220,38,38,0.88)",
  buyBg: "rgba(13,148,136,0.88)",
  sellBg: "rgba(190,24,60,0.88)",
  buy1Txt: "#22C55E",
  sell1Txt: "#EF4444",
  buyTxt: "#14B8A6",
  sellTxt: "#BE123C",
};

interface BspLabelSpec { idx: number; val: number; txt: string; bg: string; text: string; place: "above" | "below"; size?: "small" | "normal" }

function bsp(
  segs: Seg[], subSegs: Seg[], labels: BspLabelSpec[],
  offPct: number, txtWhite: boolean, dzSegs: Seg[], onlySameDir: boolean, showClass2: boolean, pre: string,
): void {
  const zn = segs.length;
  const kf = offPct / 100.0;
  if (zn >= 1) {
    for (let i = 0; i < zn; i++) {
      const z = segs[i];
      const sub: Seg[] = [];
      for (const s of subSegs) {
        if (s.sIdx >= z.sIdx && s.eIdx <= z.eIdx) sub.push(s);
      }
      const zc: Zhsu[] = [];
      zhongshu(subSegs, z, zc);
      let prevEdge: number | null = null;
      let prevLastExt: number | null = null;
      if (i >= 1) {
        const pz = segs[i - 1];
        const pzc: Zhsu[] = [];
        zhongshu(subSegs, pz, pzc);
        if (pzc.length > 0) {
          const plz = pzc[pzc.length - 1];
          prevEdge = z.dir === 1 ? plz.up : plz.lo;
        }
        let pLast: Seg | null = null;
        for (const s of subSegs) {
          if (s.sIdx >= pz.sIdx && s.eIdx <= pz.eIdx) pLast = s;
        }
        if (pLast) prevLastExt = z.dir === 1 ? pLast.ph : pLast.pl;
      }
      const allowBuy = bspAllowed(z, dzSegs, onlySameDir, true);
      const allowSell = bspAllowed(z, dzSegs, onlySameDir, false);
      if (z.dir === -1) {
        if (allowBuy) {
          const y = z.pl * (1 - kf);
          labels.push({ idx: z.eIdx, val: y, txt: pre + "1买", bg: BSP_COLORS.buy1Bg, text: txtWhite ? "#ffffff" : BSP_COLORS.buy1Txt, place: "below" });
        }
      } else if (allowSell) {
        const y = z.ph * (1 + kf);
        labels.push({ idx: z.eIdx, val: y, txt: pre + "1卖", bg: BSP_COLORS.sell1Bg, text: txtWhite ? "#ffffff" : BSP_COLORS.sell1Txt, place: "above" });
      }
      let secondBspIdx = -1;
      if (sub.length >= 3) {
        const s3 = sub[2];
        if (z.dir === 1) {
          const s3low = s3.pl;
          const lx = s3.dir > 0 ? s3.sIdx : s3.eIdx;
          secondBspIdx = lx;
          let is3 = false;
          if (prevEdge !== null && s3low > prevEdge) is3 = true;
          if (prevLastExt !== null && s3low > prevLastExt) is3 = true;
          if (allowBuy) {
            labels.push({ idx: lx, val: s3low * (1 - kf), txt: pre + (is3 ? "2+3买" : "2买"), bg: BSP_COLORS.buyBg, text: txtWhite ? "#ffffff" : BSP_COLORS.buyTxt, place: "below" });
          }
        } else {
          const s3high = s3.ph;
          const hx = s3.dir > 0 ? s3.eIdx : s3.sIdx;
          secondBspIdx = hx;
          let is3 = false;
          if (prevEdge !== null && s3high < prevEdge) is3 = true;
          if (prevLastExt !== null && s3high < prevLastExt) is3 = true;
          if (allowSell) {
            labels.push({ idx: hx, val: s3high * (1 + kf), txt: pre + (is3 ? "2+3卖" : "2卖"), bg: BSP_COLORS.sellBg, text: txtWhite ? "#ffffff" : BSP_COLORS.sellTxt, place: "above" });
          }
        }
      }
      if (showClass2 && zc.length > 0) {
        const firstZc = zc[0];
        for (const classSeg of sub) {
          const inFirstZc = classSeg.sIdx >= firstZc.sIdx && classSeg.eIdx <= firstZc.eIdx;
          if (inFirstZc && z.dir === 1 && classSeg.dir < 0) {
            const classBuyIdx = classSeg.eIdx;
            if (allowBuy && (secondBspIdx < 0 || classBuyIdx !== secondBspIdx)) {
              labels.push({ idx: classBuyIdx, val: classSeg.pl * (1 - kf), txt: pre + "类二买", bg: BSP_COLORS.buyBg, text: txtWhite ? "#ffffff" : BSP_COLORS.buyTxt, place: "below" });
            }
          } else if (inFirstZc && z.dir === -1 && classSeg.dir > 0) {
            const classSellIdx = classSeg.eIdx;
            if (allowSell && (secondBspIdx < 0 || classSellIdx !== secondBspIdx)) {
              labels.push({ idx: classSellIdx, val: classSeg.ph * (1 + kf), txt: pre + "类二卖", bg: BSP_COLORS.sellBg, text: txtWhite ? "#ffffff" : BSP_COLORS.sellTxt, place: "above" });
            }
          }
        }
      }
      for (const zh of zc) {
        if (zh.hasLeave) {
          if (z.dir === 1 && zh.leaveVal > zh.up) {
            if (allowBuy) {
              labels.push({ idx: zh.leaveIdx, val: zh.leaveVal * (1 - kf), txt: pre + "3买", bg: BSP_COLORS.buyBg, text: txtWhite ? "#ffffff" : BSP_COLORS.buyTxt, place: "below" });
            }
          } else if (z.dir === -1 && zh.leaveVal < zh.lo) {
            if (allowSell) {
              labels.push({ idx: zh.leaveIdx, val: zh.leaveVal * (1 + kf), txt: pre + "3卖", bg: BSP_COLORS.sellBg, text: txtWhite ? "#ffffff" : BSP_COLORS.sellTxt, place: "above" });
            }
          }
        }
      }
    }
  }
}

// ---------- 末端候选买卖点（对齐 Pine f_tailExtraBsp） ----------
function tailExtraBsp(zsSegs: Seg[], xdSegs: Seg[], labels: BspLabelSpec[], offPct: number, harr: number[], darr: number[]): void {
  const zn = zsSegs.length;
  const kf = offPct / 100.0;
  if (zn >= 1) {
    const lastZ = zsSegs[zn - 1];
    const inside: Seg[] = [];
    const after: Seg[] = [];
    for (const xd of xdSegs) {
      if (xd.sIdx >= lastZ.sIdx && xd.eIdx <= lastZ.eIdx) inside.push(xd);
      else if (xd.sIdx >= lastZ.eIdx) after.push(xd);
    }
    let hasBuy2 = false, hasSell2 = false;
    let buy2Val = 0.0, sell2Val = 0.0;
    let buy2Idx = -1, sell2Idx = -1;
    if (lastZ.dir > 0) {
      let firstHigh: number | null = null;
      let firstIdx = -1;
      let secondHigh: number | null = null;
      let secondIdx = -1;
      for (const xd of after) {
        const v = xd.ph;
        const vx = xd.dir > 0 ? xd.eIdx : xd.sIdx;
        if (firstHigh === null || v > firstHigh) {
          secondHigh = firstHigh;
          secondIdx = firstIdx;
          firstHigh = v;
          firstIdx = vx;
        } else if (v < firstHigh && (secondHigh === null || v > secondHigh)) {
          secondHigh = v;
          secondIdx = vx;
        }
      }
      if (secondHigh !== null && secondIdx >= 0) {
        hasSell2 = true;
        sell2Val = secondHigh;
        sell2Idx = secondIdx;
      }
    } else {
      let firstLow: number | null = null;
      let firstIdx = -1;
      let secondLow: number | null = null;
      let secondIdx = -1;
      for (const xd of after) {
        const v = xd.pl;
        const vx = xd.dir > 0 ? xd.sIdx : xd.eIdx;
        if (firstLow === null || v < firstLow) {
          secondLow = firstLow;
          secondIdx = firstIdx;
          firstLow = v;
          firstIdx = vx;
        } else if (v > firstLow && (secondLow === null || v < secondLow)) {
          secondLow = v;
          secondIdx = vx;
        }
      }
      if (secondLow !== null && secondIdx >= 0) {
        hasBuy2 = true;
        buy2Val = secondLow;
        buy2Idx = secondIdx;
      }
    }
    let hasBuy3 = false, hasSell3 = false;
    let buy3Val = 0.0, sell3Val = 0.0;
    let buy3Idx = -1, sell3Idx = -1;
    let lastUp: number | null = null;
    let lastLo: number | null = null;
    const tailNum = beichiQS(lastZ, xdSegs, 1, harr, darr).num;
    const useCenterTrack = tailNum === 1.0 || tailNum === 2.2 || tailNum === 3.2 || tailNum === 4.2;
    const useThirdTrack = tailNum === -1.0 || tailNum === 0.0 || tailNum === 2.1 || tailNum === 3.1 || tailNum === 4.1;
    const zc: Zhsu[] = [];
    if (useCenterTrack) zhongshu(xdSegs, lastZ, zc);
    if (useCenterTrack && zc.length > 0) {
      const lastZh = zc[zc.length - 1];
      lastUp = lastZh.up;
      lastLo = lastZh.lo;
    } else if (useThirdTrack && inside.length >= 3) {
      const thirdFromEnd = inside[inside.length - 3];
      lastUp = thirdFromEnd.ph;
      lastLo = thirdFromEnd.pl;
    }
    if (lastUp !== null && lastLo !== null) {
      const after1 = after.length >= 1 ? after[0] : null;
      const after2 = after.length >= 2 ? after[1] : null;
      if (after1) {
        if (lastZ.dir > 0) {
          if (after1.pl > lastUp) {
            hasBuy3 = true;
            buy3Val = after1.pl;
            buy3Idx = after1.dir > 0 ? after1.sIdx : after1.eIdx;
          }
        } else if (after1.ph < lastLo) {
          hasSell3 = true;
          sell3Val = after1.ph;
          sell3Idx = after1.dir > 0 ? after1.eIdx : after1.sIdx;
        }
      }
      if (after2) {
        if (lastZ.dir > 0) {
          if (after2.ph < lastLo) {
            hasSell3 = true;
            sell3Val = after2.ph;
            sell3Idx = after2.dir > 0 ? after2.eIdx : after2.sIdx;
          }
        } else if (after2.pl > lastUp) {
          hasBuy3 = true;
          buy3Val = after2.pl;
          buy3Idx = after2.dir > 0 ? after2.sIdx : after2.eIdx;
        }
      }
    }
    const buy3Merged = hasBuy2 && hasBuy3 && buy2Idx === buy3Idx && buy2Val === buy3Val;
    const sell3Merged = hasSell2 && hasSell3 && sell2Idx === sell3Idx && sell2Val === sell3Val;
    if (hasBuy2) {
      labels.push({ idx: buy2Idx, val: buy2Val * (1 - kf), txt: buy3Merged ? "可能的二三买合并" : "可能的2买", bg: BSP_COLORS.buyBg, text: "#ffffff", place: "below" });
    }
    if (hasSell2) {
      labels.push({ idx: sell2Idx, val: sell2Val * (1 + kf), txt: sell3Merged ? "可能的二三卖合并" : "可能的2卖", bg: BSP_COLORS.sellBg, text: "#ffffff", place: "above" });
    }
    if (hasBuy3 && !buy3Merged) {
      labels.push({ idx: buy3Idx, val: buy3Val * (1 - kf), txt: "可能的三买", bg: BSP_COLORS.buyBg, text: "#ffffff", place: "below" });
    }
    if (hasSell3 && !sell3Merged) {
      labels.push({ idx: sell3Idx, val: sell3Val * (1 + kf), txt: "可能的三卖", bg: BSP_COLORS.sellBg, text: "#ffffff", place: "above" });
    }
  }
}

// ---------- 候选分型构造（对齐 Pine f_mkDingFX / f_mkDiFX） ----------
function mkDingFX(bs: Seg[], bi1: Seg, bi2: Seg, bi3: Seg, i: number, n: number): Cand | null {
  if (i + 1 < n) {
    const nb = bs[i + 1];
    return { dir: 1, ph: bi2.ph, pl: bi2.pl, eIdx: nb.eIdx, nextIdx: bi2.eIdx, lastVal: bi3.ph, lastIdx: bi3.sIdx, secVal: bi1.ph };
  }
  return null;
}
function mkDiFX(bs: Seg[], bi1: Seg, bi2: Seg, bi3: Seg, i: number, n: number): Cand | null {
  if (i + 1 < n) {
    const nb = bs[i + 1];
    return { dir: -1, ph: bi2.ph, pl: bi2.pl, eIdx: nb.eIdx, nextIdx: bi2.eIdx, lastVal: bi3.pl, lastIdx: bi3.sIdx, secVal: bi1.pl };
  }
  return null;
}

// ---------- B.1.a / B.2.a 确认两段（对齐 Pine f_confirmB1a / f_confirmB2a） ----------
function confirmB1a(xd: Seg[], bs: Seg[], diFX: Cand[], bi2: Seg, lastDir: number): void {
  if (xd.length > 0 && diFX.length > 0 && bs.length > 0) {
    const d = diFX[diFX.length - 1];
    const last = xd[xd.length - 1];
    const s1 = qFirstSge(bs, last.eIdx);
    const s1idx = s1 >= 0 ? bs[s1].sIdx : last.sIdx;
    const xd1: Seg = { dir: -1, ph: last.ph, pl: d.pl, sIdx: s1idx, eIdx: d.eIdx, nextIdx: d.nextIdx };
    const hk = xd2High(bs, d.eIdx, bi2.eIdx);
    const s2 = qFirstSge(bs, d.eIdx);
    const s2idx = s2 >= 0 ? bs[s2].sIdx : d.eIdx;
    let nh: number;
    let e2: number;
    let nx: number;
    if (hk < 0) {
      nh = bi2.ph;
      e2 = bi2.eIdx;
      nx = bi2.eIdx;
    } else {
      const hb = bs[hk];
      nh = hb.ph;
      e2 = hb.eIdx;
      const nbk = pickByHigh(bs, d.eIdx, nh, -1);
      nx = nbk >= 0 ? bs[nbk].eIdx : hb.eIdx;
    }
    const xd2: Seg = { dir: 1, ph: nh, pl: d.pl, sIdx: s2idx, eIdx: e2, nextIdx: e2 };
    diFX.length = 0;
    if (lastDir === -1) popIfAny(xd);
    xd.push(xd1);
    xd.push(xd2);
  }
}
function confirmB2a(xd: Seg[], bs: Seg[], dingFX: Cand[], bi2: Seg, lastDir: number): void {
  if (xd.length > 0 && dingFX.length > 0 && bs.length > 0) {
    const g = dingFX[dingFX.length - 1];
    const last = xd[xd.length - 1];
    const s1 = qFirstSge(bs, last.eIdx);
    const s1idx = s1 >= 0 ? bs[s1].sIdx : last.sIdx;
    const xd1: Seg = { dir: 1, ph: g.ph, pl: last.pl, sIdx: s1idx, eIdx: g.eIdx, nextIdx: g.nextIdx };
    const lk = xd2Low(bs, g.eIdx, bi2.eIdx);
    const s2 = qFirstSge(bs, g.eIdx);
    const s2idx = s2 >= 0 ? bs[s2].sIdx : g.eIdx;
    let nl: number;
    let e2: number;
    if (lk < 0) {
      nl = bi2.pl;
      e2 = bi2.eIdx;
    } else {
      const lb = bs[lk];
      nl = lb.pl;
      e2 = lb.eIdx;
    }
    const xd2: Seg = { dir: -1, ph: g.ph, pl: nl, sIdx: s2idx, eIdx: e2, nextIdx: e2 };
    dingFX.length = 0;
    if (lastDir === 1) popIfAny(xd);
    xd.push(xd1);
    xd.push(xd2);
  }
}

// ---------- B.1.b 一般情况（bi1 向下，对齐 Pine f_generalDown） ----------
function generalDown(xd: Seg[], bs: Seg[], dingFX: Cand[], diFX: Cand[], i: number, bi1: Seg, bi2: Seg, bi3: Seg, n: number, model: boolean): void {
  const last = xd[xd.length - 1];
  const nb = bs[i + 1];
  let handled = false;
  if (model && xd.length > 2 && last.dir < 0 && last.pl === bi1.pl && bi2.ph > bi3.ph) {
    const lastf3 = xd[xd.length - 3];
    const lastf2 = xd[xd.length - 2];
    if (bi2.ph > lastf2.ph && bi2.ph >= bi1.ph && bi2.ph >= bi3.ph) {
      if (last.pl < lastf3.pl || Math.abs(bi2.ph - bi1.pl) > 0) {
        xd.push({ dir: 1, ph: bi2.ph, pl: nb.pl, sIdx: nb.sIdx, eIdx: nb.eIdx, nextIdx: bi2.eIdx });
      }
    }
  }
  if (bi2.ph >= bi1.ph && bi2.ph >= bi3.ph) {
    if (last.dir === 1) {
      if (diFX.length === 0) {
        if (dingFX.length > 0) {
          if (bi2.pl <= Math.max(bi1.ph, dingFX[dingFX.length - 1].ph)) {
            if (bi2.ph > dingFX[dingFX.length - 1].ph) {
              dingFX.length = 0;
              popIfAny(xd);
              xd.push({ dir: 1, ph: bi2.ph, pl: last.pl, sIdx: last.sIdx, eIdx: nb.eIdx, nextIdx: bi2.eIdx });
              handled = true;
            }
          }
          if (!handled && bi2.pl > Math.max(bi1.ph, dingFX[dingFX.length - 1].ph)) {
            const fx = mkDingFX(bs, bi1, bi2, bi3, i, n);
            if (fx !== null && fx.ph > dingFX[dingFX.length - 1].ph) {
              dingFX.length = 0;
              dingFX.push(fx);
              handled = true;
            }
          }
        }
        if (!handled && dingFX.length === 0) {
          if (bi2.pl <= Math.max(bi1.ph, last.ph)) {
            if (bi2.ph > last.ph) {
              popIfAny(xd);
              xd.push({ dir: 1, ph: bi2.ph, pl: last.pl, sIdx: last.sIdx, eIdx: nb.eIdx, nextIdx: bi2.eIdx });
            }
          }
          if (bi2.pl > Math.max(bi1.ph, last.ph)) {
            const fx = mkDingFX(bs, bi1, bi2, bi3, i, n);
            if (fx !== null) dingFX.push(fx);
          }
        }
      }
      if (diFX.length > 0 && bi2.ph > last.ph) {
        if (dingFX.length === 0) {
          const pre = qMaxHigh(bs, diFX[diFX.length - 1].eIdx, bi2.sIdx);
          const prev = pre === null ? -1e18 : pre;
          if (bi2.pl <= Math.max(bi1.ph, prev)) {
            if (bi1.pl >= diFX[diFX.length - 1].pl) confirmB1a(xd, bs, diFX, bi2, -1);
          }
          if (pre !== null && bi2.pl > Math.max(bi1.ph, pre)) {
            const d = diFX[diFX.length - 1];
            const s1 = qFirstSge(bs, last.eIdx);
            const s1idx = s1 >= 0 ? bs[s1].sIdx : last.sIdx;
            const nxk = qFirstSge(bs, d.eIdx);
            const nxv = nxk >= 0 ? bs[nxk].eIdx : d.eIdx;
            const xd1: Seg = { dir: -1, ph: last.ph, pl: d.pl, sIdx: s1idx, eIdx: d.eIdx, nextIdx: nxv };
            const fx = mkDingFX(bs, bi1, bi2, bi3, i, n);
            diFX.length = 0;
            xd.push(xd1);
            if (fx !== null) dingFX.push(fx);
          }
        }
      }
    } else if (last.dir === -1) {
      if (bi2.ph > last.pl && bi2.sIdx !== last.nextIdx) {
        if (diFX.length === 0) {
          if (dingFX.length > 0) {
            if (bi2.pl <= Math.max(bi1.ph, dingFX[dingFX.length - 1].ph)) {
              if (bi2.ph > dingFX[dingFX.length - 1].ph) {
                const s0 = qFirstSgeEle(bs, last.eIdx, nb.eIdx);
                const s0idx = s0 >= 0 ? bs[s0].sIdx : last.sIdx;
                dingFX.length = 0;
                xd.push({ dir: 1, ph: bi2.ph, pl: last.pl, sIdx: s0idx, eIdx: nb.eIdx, nextIdx: bi2.eIdx });
                handled = true;
              }
            }
            if (!handled && bi2.pl > Math.max(bi1.ph, dingFX[dingFX.length - 1].ph)) {
              const fx = mkDingFX(bs, bi1, bi2, bi3, i, n);
              if (fx !== null && fx.ph > dingFX[dingFX.length - 1].ph) {
                dingFX.length = 0;
                dingFX.push(fx);
                handled = true;
              }
            }
          }
          if (!handled && dingFX.length === 0) {
            const pre = qMaxHigh(bs, last.eIdx, bi2.sIdx);
            const prev = pre === null ? -1e18 : pre;
            if (bi2.pl <= Math.max(bi1.ph, prev)) {
              if (bi1.pl >= last.pl) {
                const s0 = qFirstSgeEle(bs, last.eIdx, nb.eIdx);
                const s0idx = s0 >= 0 ? bs[s0].sIdx : last.sIdx;
                xd.push({ dir: 1, ph: bi2.ph, pl: last.pl, sIdx: s0idx, eIdx: nb.eIdx, nextIdx: bi2.eIdx });
              }
            }
            if (pre !== null && bi2.pl > Math.max(bi1.ph, pre)) {
              const fx = mkDingFX(bs, bi1, bi2, bi3, i, n);
              if (fx !== null && dingFX.length === 0) dingFX.push(fx);
            }
          }
        }
        if (diFX.length > 0 && bi2.ph > last.ph) {
          if (dingFX.length === 0) {
            const pre = qMaxHigh(bs, diFX[diFX.length - 1].eIdx, bi2.sIdx);
            const prev = pre === null ? -1e18 : pre;
            if (bi2.pl <= Math.max(bi1.ph, prev)) {
              if (bi1.pl >= diFX[diFX.length - 1].pl) confirmB1a(xd, bs, diFX, bi2, -1);
            }
            if (pre !== null && bi2.pl > Math.max(bi1.ph, pre)) {
              const d = diFX[diFX.length - 1];
              const s1 = qFirstSge(bs, last.eIdx);
              const s1idx = s1 >= 0 ? bs[s1].sIdx : last.sIdx;
              const nxk = qFirstSge(bs, d.eIdx);
              const nxv = nxk >= 0 ? bs[nxk].eIdx : d.eIdx;
              const xd1: Seg = { dir: -1, ph: last.ph, pl: d.pl, sIdx: s1idx, eIdx: d.eIdx, nextIdx: nxv };
              const fx = mkDingFX(bs, bi1, bi2, bi3, i, n);
              diFX.length = 0;
              popIfAny(xd);
              xd.push(xd1);
              if (fx !== null) dingFX.push(fx);
            }
          }
        }
      }
    }
  }
}

// ==================== 主管线（对齐 Pine 1762-2103 绘图部分） ====================
// 颜色/宽度对齐 Pine 默认：笔 #8A94A6 w1、线段 #22A7F0 w2、走势 #D8A31A w2、
// 大走势 #B15CFF w3、走势中枢填充 rgba(47,128,237,.10)/边框(.54)、
// 大走势中枢填充 rgba(177,92,255,.09)/边框(.50)。

const BI_COLOR = "rgba(138,148,166,0.88)";
const XD_COLOR = "#22A7F0";
const ZS_COLOR = "#D8A31A";
const DZ_COLOR = "#B15CFF";
const ZHSU_FILL = "rgba(47,128,237,0.10)";
const ZHSU_BORDER = "rgba(47,128,237,0.54)";
const ZHSU_D_FILL = "rgba(177,92,255,0.09)";
const ZHSU_D_BORDER = "rgba(177,92,255,0.50)";

const BC_COLORS = {
  upTop: "#EF4444", upBottom: "#22C55E", internal: "#F59E0B", none: "#64748B",
};

function buildChanlun(candles: Candle[], options?: ChanlunOptions): ChanlunModel {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const sorted = [...candles].sort((a, b) => a.time - b.time);
  const N = sorted.length;
  if (N < 30) return EMPTY_CHANLUN;
  const timeAt = (idx: number) => {
    const i = Math.max(0, Math.min(N - 1, idx));
    return sorted[i].time;
  };

  // -------- 1) K线包含处理 --------
  const mh: number[] = [];
  const ml: number[] = [];
  const mb: number[] = [];
  for (let i = 0; i < N; i++) {
    const h = sorted[i].high;
    const l = sorted[i].low;
    if (mh.length < 1) {
      mh.push(h);
      ml.push(l);
      mb.push(i);
    } else {
      const ph = mh[mh.length - 1];
      const pl = ml[ml.length - 1];
      const contain = (h >= ph && l <= pl) || (h <= ph && l >= pl);
      if (contain) {
        let up = true;
        if (mh.length >= 2) up = mh[mh.length - 1] >= mh[mh.length - 2];
        const nh = up ? Math.max(h, ph) : Math.min(h, ph);
        const nl = up ? Math.max(l, pl) : Math.min(l, pl);
        mh[mh.length - 1] = nh;
        ml[ml.length - 1] = nl;
        if (up && h > ph) mb[mb.length - 1] = i;
        if (!up && l < pl) mb[mb.length - 1] = i;
      } else {
        mh.push(h);
        ml.push(l);
        mb.push(i);
      }
    }
  }
  const M = mh.length;

  // -------- 2) 分型识别（3根合并K线） --------
  const fxType: number[] = [];
  const fxVal: number[] = [];
  const fxBar: number[] = [];
  const fxMidx: number[] = [];
  if (M >= 3) {
    for (let i = 1; i <= M - 2; i++) {
      const h0 = mh[i - 1], h1 = mh[i], h2 = mh[i + 1];
      const l0 = ml[i - 1], l1 = ml[i], l2 = ml[i + 1];
      const ding = h1 > h0 && h1 > h2 && l1 > l0 && l1 > l2;
      const di = h1 < h0 && h1 < h2 && l1 < l0 && l1 < l2;
      if (ding) {
        fxType.push(1);
        fxVal.push(h1);
        fxBar.push(mb[i]);
        fxMidx.push(i);
      } else if (di) {
        fxType.push(-1);
        fxVal.push(l1);
        fxBar.push(mb[i]);
        fxMidx.push(i);
      }
    }
  }

  // -------- 3) 分型→笔端点：顶底交替 + 最小间隔 --------
  const biVal: number[] = [];
  const biBar: number[] = [];
  const biDir: number[] = [];
  const biMidx: number[] = [];
  const F = fxType.length;
  if (F >= 1) {
    for (let i = 0; i < F; i++) {
      const t = fxType[i];
      const v = fxVal[i];
      const b = fxBar[i];
      const mi = fxMidx[i];
      if (biDir.length === 0) {
        biVal.push(v);
        biBar.push(b);
        biDir.push(t);
        biMidx.push(mi);
      } else {
        const lt = biDir[biDir.length - 1];
        const lv = biVal[biVal.length - 1];
        const lmi = biMidx[biMidx.length - 1];
        const lb = biBar[biBar.length - 1];
        if (t === lt) {
          const repl = t > 0 ? v >= lv : v <= lv;
          if (repl) {
            biVal[biVal.length - 1] = v;
            biBar[biBar.length - 1] = b;
            biMidx[biMidx.length - 1] = mi;
          }
        } else if (mi - lmi >= opts.minBiGap - 1 && b - lb >= opts.minBiGapR - 1) {
          biVal.push(v);
          biBar.push(b);
          biDir.push(t);
          biMidx.push(mi);
        }
      }
    }
  }

  // 预先用已确认笔计算最后走势高低点，供末端临时成笔判断是否创走势新高/新低。
  let tailTrendHigh: number | null = null;
  let tailTrendLow: number | null = null;
  const preEP = biVal.length;
  if (preEP >= 2) {
    const preTailBiSegs: Seg[] = [];
    for (let i = 0; i <= preEP - 2; i++) {
      const v1 = biVal[i];
      const v2 = biVal[i + 1];
      const b1 = biBar[i];
      const b2 = biBar[i + 1];
      const d1 = biDir[i];
      const bdir = d1 === -1 ? 1 : -1;
      const ph = Math.max(v1, v2);
      const pl = Math.min(v1, v2);
      preTailBiSegs.push({ dir: bdir, ph, pl, sIdx: b1, eIdx: b2, nextIdx: b2 });
    }
    const preTailXdSegs = preTailBiSegs.length >= 5 ? dlbi(calcXD(preTailBiSegs, opts.modelXD), preTailBiSegs) : [];
    const preTailZsSegs = preTailXdSegs.length >= 5 ? dlbi(calcXD(preTailXdSegs, opts.modelZS), preTailXdSegs) : [];
    if (preTailZsSegs.length > 0) {
      const preLastZ = preTailZsSegs[preTailZsSegs.length - 1];
      tailTrendHigh = preLastZ.ph;
      tailTrendLow = preLastZ.pl;
    }
  }

  // -------- 3.5) 末端临时成笔 --------
  if (biDir.length > 0 && M >= 2) {
    const lastDir = biDir[biDir.length - 1];
    const lastVal = biVal[biVal.length - 1];
    const lastBar = biBar[biBar.length - 1];
    const lastMi = biMidx[biMidx.length - 1];
    const startMi = lastMi + 1;
    if (startMi <= M - 1) {
      let bestMi = -1;
      let bestBar = -1;
      let bestVal: number | null = null;
      if (lastDir === -1) {
        for (let k = startMi; k <= M - 1; k++) {
          const h = mh[k];
          if (bestVal === null || h > bestVal) {
            bestVal = h;
            bestMi = k;
            bestBar = mb[k];
          }
        }
        const bestGapOk = bestMi >= 0 && bestMi - lastMi > opts.minBiGap;
        const trendBreakOk = bestVal !== null && tailTrendHigh !== null && bestVal > tailTrendHigh && bestBar >= 0 && bestBar - lastBar > opts.minBiGapR;
        if ((bestGapOk || trendBreakOk) && bestVal !== null && bestVal > lastVal) {
          biVal.push(bestVal);
          biBar.push(bestBar);
          biDir.push(1);
          biMidx.push(bestMi);
        }
      } else {
        for (let k = startMi; k <= M - 1; k++) {
          const l = ml[k];
          if (bestVal === null || l < bestVal) {
            bestVal = l;
            bestMi = k;
            bestBar = mb[k];
          }
        }
        const bestGapOk = bestMi >= 0 && bestMi - lastMi > opts.minBiGap;
        const trendBreakOk = bestVal !== null && tailTrendLow !== null && bestVal < tailTrendLow && bestBar >= 0 && bestBar - lastBar > opts.minBiGapR;
        if ((bestGapOk || trendBreakOk) && bestVal !== null && bestVal < lastVal) {
          biVal.push(bestVal);
          biBar.push(bestBar);
          biDir.push(-1);
          biMidx.push(bestMi);
        }
      }
    }
  }

  // -------- 4) 端点序列 → 笔对象数组 --------
  const biSegs: Seg[] = [];
  const EP = biVal.length;
  if (EP >= 2) {
    for (let i = 0; i <= EP - 2; i++) {
      const v1 = biVal[i];
      const v2 = biVal[i + 1];
      const b1 = biBar[i];
      const b2 = biBar[i + 1];
      const d1 = biDir[i];
      const bdir = d1 === -1 ? 1 : -1;
      const ph = Math.max(v1, v2);
      const pl = Math.min(v1, v2);
      biSegs.push({ dir: bdir, ph, pl, sIdx: b1, eIdx: b2, nextIdx: b2 });
    }
  }

  // -------- 5) 递归：笔→线段→走势→大走势T1 --------
  const xdSegs = biSegs.length >= 5 ? dlbi(calcXD(biSegs, opts.modelXD), biSegs) : [];
  const zsSegs = xdSegs.length >= 5 ? dlbi(calcXD(xdSegs, opts.modelZS), xdSegs) : [];
  const dzSegs = zsSegs.length >= 5 ? dlbi(calcXD(zsSegs, opts.modelZS), zsSegs) : [];

  // MACD 数组（tfZS/tfDZS 留空 = 当前周期，与 sIdx/eIdx 按 candle 下标对齐）
  const closes = sorted.map((c) => c.close);
  const { dif, hist } = macdArrays(closes, opts.macdFast, opts.macdSlow, opts.macdSignal);

  // -------- 6) 中枢识别 --------
  const zhsuList: Zhsu[] = [];
  if (zsSegs.length > 0) {
    for (const z of zsSegs) zhongshu(xdSegs, z, zhsuList);
  }
  const zhsuListD: Zhsu[] = [];
  if (dzSegs.length > 0) {
    for (const dz of dzSegs) zhongshu(zsSegs, dz, zhsuListD);
  }

  // -------- 6.5) 买卖点（纯形态学） --------
  const bspLabels: BspLabelSpec[] = [];
  bsp(zsSegs, xdSegs, bspLabels, 0.6, true, dzSegs, false, true, "");
  tailExtraBsp(zsSegs, xdSegs, bspLabels, 0.6, hist, dif);
  bsp(dzSegs, zsSegs, bspLabels, 1.0, false, [], false, false, "大级别走势");

  // -------- 7) 背驰判定（mode=1 MACD柱面积和） --------
  const bcLabels: BspLabelSpec[] = [];
  if (zsSegs.length >= 1) {
    const zLast = zsSegs[zsSegs.length - 1];
    const r = beichiQS(zLast, xdSegs, 1, hist, dif);
    const py = zLast.dir > 0 ? zLast.ph : zLast.pl;
    const bcTxt = r.bcSt === 1 ? (zLast.dir > 0 ? "顶背驰" : "底背驰") : r.bcSt === 2 ? "离开段内部背驰" : "不背驰";
    const bcC = r.bcSt === 1 ? (zLast.dir > 0 ? BC_COLORS.upTop : BC_COLORS.upBottom) : r.bcSt === 2 ? BC_COLORS.internal : BC_COLORS.none;
    bcLabels.push({
      idx: zLast.eIdx, val: py, txt: bcTxt, bg: withAlpha(bcC, 0.8), text: "#ffffff",
      place: zLast.dir > 0 ? "above" : "below", size: "small",
    });
  }
  if (dzSegs.length >= 1) {
    const dLast = dzSegs[dzSegs.length - 1];
    const r = beichiQS(dLast, zsSegs, 1, hist, dif);
    const dpy = dLast.dir > 0 ? dLast.ph : dLast.pl;
    const dTxt = (r.bcSt === 1 ? (dLast.dir > 0 ? "顶背驰" : "底背驰") : r.bcSt === 2 ? "离开段内部背驰" : "不背驰") + "T1";
    const dC = r.bcSt === 1 ? (dLast.dir > 0 ? BC_COLORS.upTop : BC_COLORS.upBottom) : r.bcSt === 2 ? BC_COLORS.internal : BC_COLORS.none;
    bcLabels.push({
      idx: dLast.eIdx, val: dpy, txt: dTxt, bg: withAlpha(dC, 0.9), text: "#ffffff",
      place: dLast.dir > 0 ? "above" : "below", size: "normal",
    });
  }

  // -------- 8) 输出模型 --------
  const lines: ChanlunLine[] = [];
  const boxes: ChanlunBox[] = [];
  const labels: ChanlunLabel[] = [];
  const pushSegs = (segs: Seg[], kind: "bi" | "xd" | "zs" | "dz") => {
    for (const s of segs) {
      lines.push({
        fromTime: timeAt(s.sIdx), toTime: timeAt(s.eIdx),
        y1: s.dir > 0 ? s.pl : s.ph, y2: s.dir > 0 ? s.ph : s.pl, kind,
      });
    }
  };
  pushSegs(biSegs, "bi");
  pushSegs(xdSegs, "xd");
  pushSegs(zsSegs, "zs");
  pushSegs(dzSegs, "dz");
  for (const zh of zhsuList) {
    boxes.push({ fromTime: timeAt(zh.sIdx), toTime: timeAt(zh.eIdx), up: zh.up, lo: zh.lo, kind: "zhsu" });
  }
  for (const zh of zhsuListD) {
    boxes.push({ fromTime: timeAt(zh.sIdx), toTime: timeAt(zh.eIdx), up: zh.up, lo: zh.lo, kind: "zhsuD" });
  }
  for (const spec of [...bspLabels, ...bcLabels]) {
    if (spec.idx < 0 || spec.idx >= N) continue;
    labels.push({
      time: timeAt(spec.idx), price: spec.val, text: spec.txt,
      color: spec.text, bg: spec.bg, size: spec.size ?? "small", place: spec.place,
    });
  }
  return { lines, boxes, labels };
}

function withAlpha(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export { buildChanlun };
