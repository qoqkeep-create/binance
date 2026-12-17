import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, FolderPlus, LoaderCircle, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import type { MarketRow } from "./lib/binance";
import {
  createCustomGroupId,
  DEFAULT_SYMBOL_GROUP_ID,
  MAX_GROUP_SYMBOLS,
  MAX_SYMBOL_GROUPS,
  type SignalSymbolGroup,
} from "./lib/signalConfig";

export default function SignalSymbolGroupsDialog({
  groups,
  initialGroupId = DEFAULT_SYMBOL_GROUP_ID,
  markets,
  loadingMarkets,
  marketError,
  onSaveGroups,
  onDeleteGroup,
  onRetryMarkets,
  onClose,
}: {
  groups: readonly SignalSymbolGroup[];
  initialGroupId?: string;
  markets: readonly MarketRow[];
  loadingMarkets: boolean;
  marketError: string | null;
  onSaveGroups: (next: SignalSymbolGroup[] | ((current: SignalSymbolGroup[]) => SignalSymbolGroup[])) => void;
  onDeleteGroup: (groupId: string) => void;
  onRetryMarkets: () => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [activeId, setActiveId] = useState<string>(() => (
    groups.some((group) => group.id === initialGroupId) ? initialGroupId : DEFAULT_SYMBOL_GROUP_ID
  ));
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const activeGroup = useMemo(
    () => groups.find((group) => group.id === activeId) ?? groups[0],
    [groups, activeId],
  );
  const activeSymbols = useMemo(() => new Set(activeGroup?.symbols ?? []), [activeGroup?.symbols]);
  const normalizedQuery = query.trim().replace(/\//g, "").toUpperCase();
  const filteredMarkets = useMemo(
    () => markets.filter((row) => row.symbol.includes(normalizedQuery)),
    [markets, normalizedQuery],
  );

  function createGroup() {
    const trimmed = newName.replace(/\p{C}/gu, "").trim();
    if (!trimmed) {
      setNotice("请输入分组名称");
      return;
    }
    if (trimmed.length > 24) {
      setNotice("分组名称不能超过 24 个字符");
      return;
    }
    if (groups.length >= MAX_SYMBOL_GROUPS) {
      setNotice(`最多可创建 ${MAX_SYMBOL_GROUPS} 个分组`);
      return;
    }
    if (groups.some((group) => group.name === trimmed)) {
      setNotice("已存在同名分组");
      return;
    }
    const id = createCustomGroupId(groups);
    onSaveGroups((current) => [...current, { id, name: trimmed, symbols: [] }]);
    setActiveId(id);
    setNewName("");
    setNotice("");
  }

  function commitRename(groupId: string) {
    const trimmed = editingName.replace(/\p{C}/gu, "").trim();
    if (!trimmed) {
      setNotice("分组名称不能为空");
      return;
    }
    if (trimmed.length > 24) {
      setNotice("分组名称不能超过 24 个字符");
      return;
    }
    if (groups.some((group) => group.id !== groupId && group.name === trimmed)) {
      setNotice("已存在同名分组");
      return;
    }
    onSaveGroups((current) => current.map((group) => (group.id === groupId ? { ...group, name: trimmed } : group)));
    setEditingId(null);
    setEditingName("");
    setNotice("");
  }

  function removeGroup(groupId: string) {
    if (groupId === DEFAULT_SYMBOL_GROUP_ID) return;
    onDeleteGroup(groupId);
    if (activeId === groupId) setActiveId(DEFAULT_SYMBOL_GROUP_ID);
    if (editingId === groupId) setEditingId(null);
    setNotice("");
  }

  function toggleSymbol(symbol: string) {
    if (!activeGroup) return;
    const exists = activeSymbols.has(symbol);
    if (!exists && activeGroup.symbols.length >= MAX_GROUP_SYMBOLS) {
      setNotice(`单个分组最多添加 ${MAX_GROUP_SYMBOLS} 个币种`);
      return;
    }
    setNotice("");
    onSaveGroups((current) => current.map((group) => {
      if (group.id !== activeGroup.id) return group;
      const symbols = exists
        ? group.symbols.filter((item) => item !== symbol)
        : [...group.symbols, symbol];
      return { ...group, symbols };
    }));
  }

  return createPortal(
    <dialog
      ref={dialogRef}
      className="signal-selection-dialog signal-groups-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
      }}
    >
      <header>
        <h2 id={titleId}><FolderPlus size={16} aria-hidden="true" />币种分组管理</h2>
        <button className="signal-selection-close" type="button" aria-label="关闭币种分组管理" onClick={onClose}>
          <X size={17} aria-hidden="true" />
        </button>
      </header>
      <div className="signal-groups-body">
        <aside className="signal-groups-sidebar" aria-label="分组列表">
          <form
            className="signal-groups-create"
            onSubmit={(event) => { event.preventDefault(); createGroup(); }}
          >
            <input
              value={newName}
              maxLength={24}
              placeholder="新建分组名称"
              aria-label="新分组名称"
              onChange={(event) => { setNewName(event.target.value.replace(/\p{C}/gu, "")); setNotice(""); }}
            />
            <button type="submit" disabled={groups.length >= MAX_SYMBOL_GROUPS} title="创建分组">
              <Plus size={14} aria-hidden="true" />创建
            </button>
          </form>
          <div className="signal-groups-list">
            {groups.map((group) => {
              const isDefault = group.id === DEFAULT_SYMBOL_GROUP_ID;
              const isActive = activeGroup?.id === group.id;
              const isEditing = editingId === group.id;
              return (
                <div className={`signal-group-item${isActive ? " is-active" : ""}`} key={group.id}>
                  {isEditing ? (
                    <form
                      className="signal-group-rename"
                      onSubmit={(event) => { event.preventDefault(); commitRename(group.id); }}
                    >
                      <input
                        value={editingName}
                        maxLength={24}
                        aria-label="修改分组名称"
                        autoFocus
                        onChange={(event) => setEditingName(event.target.value.replace(/\p{C}/gu, ""))}
                      />
                      <button type="submit" aria-label="保存名称"><Check size={13} aria-hidden="true" /></button>
                      <button type="button" aria-label="取消改名" onClick={() => setEditingId(null)}><X size={13} aria-hidden="true" /></button>
                    </form>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="signal-group-select"
                        aria-pressed={isActive}
                        onClick={() => { setActiveId(group.id); setNotice(""); }}
                      >
                        <span className="signal-group-name">{group.name}</span>
                        {isDefault && <em className="signal-group-badge">默认</em>}
                        <span className="signal-group-count">{group.symbols.length}</span>
                      </button>
                      {!isDefault && (
                        <span className="signal-group-actions">
                          <button
                            type="button"
                            aria-label={`重命名${group.name}`}
                            title="重命名"
                            onClick={() => { setEditingId(group.id); setEditingName(group.name); }}
                          >
                            <Pencil size={12} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="is-danger"
                            aria-label={`删除${group.name}`}
                            title="删除分组"
                            onClick={() => removeGroup(group.id)}
                          >
                            <Trash2 size={12} aria-hidden="true" />
                          </button>
                        </span>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </aside>
        <section className="signal-groups-added" aria-label="已添加币种">
          <div className="signal-groups-added-head">
            <strong>{activeGroup?.name ?? "默认分组"}</strong>
            <span>{activeGroup?.symbols.length ?? 0} 个币种</span>
          </div>
          <div className="signal-groups-added-list">
            {(!activeGroup || activeGroup.symbols.length === 0) ? (
              <p className="signal-config-status">暂未添加币种</p>
            ) : (
              activeGroup.symbols.map((symbol) => (
                <div className="signal-groups-added-row" key={symbol}>
                  <span className="signal-groups-added-name">
                    {symbol.replace(/USDT$/, "")}
                    <small>/USDT</small>
                  </span>
                  <button
                    type="button"
                    className="signal-groups-remove-symbol"
                    aria-label={`移出 ${symbol}`}
                    title="移出"
                    onClick={() => toggleSymbol(symbol)}
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
        <section className="signal-groups-picker" aria-label="分组币种编辑">
          <div className="signal-groups-search">
            <Search size={15} aria-hidden="true" />
            <input
              value={query}
              maxLength={80}
              placeholder="搜索市值前 100 币种"
              aria-label="搜索要添加的币种"
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => setQuery(event.target.value.replace(/\p{C}/gu, ""))}
            />
            {query && (
              <button type="button" className="signal-selection-close" aria-label="清除搜索" onClick={() => setQuery("")}>
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
          {marketError && (
            <div className="signal-config-error" role="alert">
              <span>{marketError}</span>
              <button type="button" onClick={onRetryMarkets}>重试</button>
            </div>
          )}
          <div className="signal-groups-contracts" aria-busy={loadingMarkets}>
            {loadingMarkets && (
              <p className="signal-config-status" role="status">
                <LoaderCircle size={15} className="spin" aria-hidden="true" />正在读取币种…
              </p>
            )}
            {!loadingMarkets && !marketError && filteredMarkets.length === 0 && (
              <p className="signal-config-status">
                {markets.length ? "未找到相关币种" : "暂无可用合约"}
              </p>
            )}
            {!loadingMarkets && filteredMarkets.map((row) => {
              const added = activeSymbols.has(row.symbol);
              return (
                <div className="signal-groups-contract-row" key={row.symbol}>
                  <span className="signal-groups-contract-name">
                    <strong>{row.baseAsset}<small>/USDT</small></strong>
                    <span>永续合约</span>
                  </span>
                  <button
                    type="button"
                    className={`signal-groups-toggle${added ? " is-added" : ""}`}
                    aria-pressed={added}
                    aria-label={`${added ? "移出" : "添加"} ${row.symbol}`}
                    onClick={() => toggleSymbol(row.symbol)}
                  >
                    {added ? <><Check size={12} aria-hidden="true" />已添加</> : <><Plus size={12} aria-hidden="true" />添加</>}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
      <footer>
        {notice
          ? <span className="signal-groups-hint" role="alert">{notice}</span>
          : <span className="signal-groups-hint">分组与币种自动同步到账号</span>}
        <button className="signal-selection-confirm" type="button" onClick={onClose}>确定</button>
      </footer>
    </dialog>,
    document.body,
  );
}
