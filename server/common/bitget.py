"""Bitget Classic and UTA adapters for the existing order lifecycle.

Only the explicit Bitget paths below leave this process. Order acknowledgement
is never a fill. A lost acknowledgement is reconciled by clientOid.
"""
import base64
import hashlib
import hmac
import json
import time
from decimal import Decimal
from urllib.parse import urlencode

import requests
from django.core.cache import cache

from common.binance import BinanceApiError as Error
from market_stream.bitget import PRODUCT, _get

V2 = "/api/v2/mix/"
V3 = "/api/v3/"


def sign(secret, message):
    return base64.b64encode(hmac.digest(secret.encode(), message.encode(), "sha256")).decode()


def _require_list(value):
    if not isinstance(value, list) or any(not isinstance(row, dict) for row in value):
        raise Error("Bitget 返回列表格式异常，无法确认账户状态")
    return value


def _number(value):
    result = Decimal(str(value))
    if not result.is_finite():
        raise Error("Bitget 数值异常")
    return result


def _mode(mode):
    if mode not in {"hedge_mode", "one_way_mode"}:
        raise Error("Bitget 持仓模式未确认")
    return mode == "hedge_mode"


class Bitget:
    def __init__(self, credentials):
        if credentials.trading_mode != "ordinary" or credentials.exchange_account not in {"classic", "uta"}:
            raise Error("请使用 Bitget 普通合约账户绑定")
        if not all((credentials.api_key, credentials.secret_key, credentials.passphrase)):
            raise Error("Bitget API 凭据不完整")
        self.c = credentials
        self.uta = credentials.exchange_account == "uta"
        self.product = {"category" if self.uta else "productType": PRODUCT}
        self.order = V3 + "trade/" if self.uta else V2 + "order/"

    def call(self, path, params=None, *, write=False):
        if not path.startswith(("/api/v2/", V3)):
            raise Error("不支持的 Bitget 接口")
        params = {k: v for k, v in (params or {}).items() if v not in ("", None)}
        method = "POST" if write else "GET"
        target = path if write or not params else path + "?" + urlencode(sorted(params.items()))
        body = json.dumps(params, separators=(",", ":")) if write else ""
        stamp = str(int(time.time() * 1000))
        headers = {"ACCESS-KEY": self.c.api_key, "ACCESS-PASSPHRASE": self.c.passphrase,
                   "ACCESS-TIMESTAMP": stamp, "Content-Type": "application/json",
                   "ACCESS-SIGN": sign(self.c.secret_key, stamp + method + target + body)}
        try:
            response = requests.request(method, "https://api.bitget.com" + target, data=body or None,
                                        headers=headers, timeout=(3, 8), allow_redirects=False)
            data = response.json()
            code = str(data["code"])
        except (requests.RequestException, ValueError, TypeError, KeyError):
            raise Error("Bitget 请求结果无法确认", outcome_unknown=write) from None
        if code != "00000" or response.status_code != 200:
            unknown = write and (response.status_code >= 500 or response.status_code in {408, 429}
                                 or code in {"40010", "40725", "45001", "40786", "25212", "25000", "25001"})
            auth = code in {"40006", "40009", "40012", "40014", "40018", "40036", "40037", "40038"}
            message = "Bitget 密钥、签名、口令或权限校验失败" if auth else "Bitget 接口请求失败"
            raise Error(f"{message} ({code})", code="-2015" if auth else code, outcome_unknown=unknown,
                        account_rate_limited=response.status_code == 429)
        if "data" not in data:
            raise Error("Bitget 缺少响应内容", outcome_unknown=write)
        return data["data"]

    def config(self):
        if self.uta:
            info = self.call(V3 + "account/info")
            config = self.call(V3 + "account/settings")
            trade = info["permType"] == "read-and-write" and "uta_trade" in info["permissions"]
            dual = _mode(config["holdMode"])
            multi = config.get("assetMode") == "multi_assets"
        else:
            info = self.call("/api/v2/spot/account/info")
            trade = {"coow", "cpow"}.issubset(info["authorities"])
            config = self.classic_account("BTCUSDT")
            dual = _mode(config["posMode"])
            multi = config.get("assetMode") == "union"
        return dict(uid=str(info["userId"]), canTrade=trade, dualSidePosition=dual, multiAssetsMargin=multi)

    def classic_account(self, symbol):
        return self.call(V2 + "account/account", dict(**self.product, symbol=symbol, marginCoin="USDT"))

    def balance(self):
        if self.uta:
            data = self.call(V3 + "account/assets")
            rows = [r for r in _require_list(data["assets"]) if r["coin"] == "USDT"]
            if len(rows) != 1:
                raise Error("Bitget 未返回唯一的 USDT 资产")
            row = rows[0]
            return dict(asset="USDT", balance=row["equity"], availableBalance=row["available"],
                        walletBalance=row["balance"], risk=data.get("mgnRatio"))
        row = self.classic_account("BTCUSDT")
        return dict(asset="USDT", balance=row["accountEquity"], availableBalance=row["available"],
                    walletBalance=str(_number(row["accountEquity"]) - _number(row.get("unrealizedPL") or "0")),
                    risk=row.get("crossedRiskRate"))

    def positions(self, symbol):
        if self.uta:
            rows = self.pages(V3+"position/current-position", dict(**self.product, symbol=symbol), "list")
        else:
            rows = _require_list(self.call(V2+"position/all-position", dict(**self.product, marginCoin="USDT")))
        result = []
        for r in rows:
            if symbol and r["symbol"] != symbol:
                continue
            side = r["posSide" if self.uta else "holdSide"]
            dual = _mode(r["holdMode" if self.uta else "posMode"])
            qty = _number(r["total"])
            if side not in ("long", "short") or qty < 0:
                raise Error("Bitget 仓位方向或数量无效")
            result.append(dict(symbol=r["symbol"], positionAmt=str(qty if side=="long" else -qty),
                               positionSide=side.upper() if dual else "BOTH", markPrice=r["markPrice"],
                               entryPrice=r["avgPrice" if self.uta else "openPriceAvg"], leverage=r["leverage"],
                               positionInitialMargin=r["positionBalance" if self.uta else "marginSize"],
                               unRealizedProfit=r["unrealisedPnl" if self.uta else "unrealizedPL"],
                               isolated=r["marginMode"]=="isolated", updateTime=r["updatedTime" if self.uta else "uTime"]))
        return result

    def pages(self, path, params, field, limit=1000):
        result = []
        cursor = "cursor" if self.uta else "idLessThan"
        args = dict(params)
        while len(result) < limit:
            args["limit"] = str(min(100, limit-len(result)))
            data = self.call(path, args)
            if isinstance(data, list):
                if len(data) >= int(args["limit"]):
                    raise Error("Bitget 返回的活动委托可能不完整")
                return _require_list(data)
            rows = _require_list(data[field])
            result.extend(rows)
            after = data.get("cursor" if self.uta else "endId")
            if not rows or not after or (not self.uta and len(rows) < int(args["limit"])):
                return result
            if after == args.get(cursor):
                raise Error("Bitget 翻页游标重复")
            args[cursor] = after
        if any(name in path for name in ("unfilled", "pending", "current-position")):
            raise Error("Bitget 活动委托或仓位超出查询上限")
        return result

    def order_row(self, r):
        dual = _mode(r["holdMode" if self.uta else "posMode"])
        side = r["side"].upper()
        pos = r["posSide"].upper() if dual else "BOTH"
        close = str(r.get("reduceOnly")).lower() == "yes" or r.get("tradeSide") == "close"
        if dual and not self.uta and r.get("tradeSide") in {"open","close"}:
            side = "BUY" if (pos=="LONG") != close else "SELL"
        state = r.get("orderStatus") or r.get("status") or r.get("state")
        if not state or not r["orderId"]:
            raise Error("Bitget 未返回订单状态或编号")
        return dict(symbol=r["symbol"].upper(), orderId=str(r["orderId"]), clientOrderId=r.get("clientOid"),
                    positionSide=pos, side=side, reduceOnly=close, status=state.upper(),
                    origQty=r["qty" if self.uta else "size"], executedQty=r["cumExecQty" if self.uta else "baseVolume"],
                    price=r.get("price"), avgPrice=r.get("avgPrice" if self.uta else "priceAvg"),
                    type=r.get("orderType","").upper(), time=r.get("createdTime" if self.uta else "cTime"),
                    updateTime=r.get("updatedTime" if self.uta else "uTime"))

    def detail(self, q):
        args = dict(orderId=q.get("orderId"), clientOid=q.get("origClientOrderId"))
        if not self.uta:
            args.update(self.product, symbol=q["symbol"])
        row = self.order_row(self.call(self.order + ("order-info" if self.uta else "detail"), args))
        if (row["symbol"] != q["symbol"] or (args["orderId"] and row["orderId"] != str(args["orderId"]))
                or (args["clientOid"] and row["clientOrderId"] != args["clientOid"])):
            raise Error("Bitget 订单身份不匹配")
        return row

    def place(self, q):
        symbol, side = q["symbol"], q["side"].lower()
        pos = q.get("positionSide", "BOTH").lower()
        if side not in {"buy","sell"} or pos not in {"long","short","both"}:
            raise Error("订单方向错误")
        force = {"GTX":"post_only","GTC":"gtc","IOC":"ioc","FOK":"fok"}[q.get("timeInForce","GTC")]
        args = dict(**self.product, symbol=symbol, orderType=q["type"].lower(),
                    clientOid=q.get("newClientOrderId"), side=side)
        if self.uta:
            config = self.call(V3+"account/settings")
            dual = _mode(config["holdMode"])
            cfg = next((x for x in config["symbolConfigList"] if x["category"] == PRODUCT and x["symbol"] == symbol), {})
            args.update(qty=q["quantity"], marginMode=cfg.get("marginMode"))
            if dual:
                args["posSide"] = pos
        else:
            cfg = self.classic_account(symbol)
            dual = _mode(cfg["posMode"])
            args.update(size=q["quantity"], marginMode=cfg["marginMode"], marginCoin="USDT")
            if dual:
                args["side"] = "buy" if pos == "long" else "sell"
                args["tradeSide"] = "open" if args["side"] == side else "close"
        if dual != (pos != "both"):
            raise Error("Bitget 持仓模式已改变，请刷新")
        if not dual and q.get("reduceOnly") == "true":
            args["reduceOnly"] = "yes" if self.uta else "YES"
        if q["type"] == "LIMIT":
            args["price"] = q["price"]
            args["timeInForce" if self.uta else "force"] = force
        result = self.call(self.order+"place-order", args, write=True)
        if not result or not result.get("orderId"):
            raise Error("Bitget 下单回执待核对", outcome_unknown=True)
        if q["type"] == "LIMIT":
            return result
        try:
            return self.detail(dict(symbol=symbol, orderId=result["orderId"]))
        except Exception as exc:
            raise Error("Bitget 下单后成交状态待核对", outcome_unknown=True) from exc

    def cancel(self, q):
        args = dict(orderId=q["orderId"])
        if not self.uta:
            args.update(self.product, symbol=q["symbol"], marginCoin="USDT")
        self.call(self.order+"cancel-order", args, write=True)
        try:
            row = self.detail(q)
            if row["status"] not in ("CANCELED","CANCELLED","FILLED"):
                raise Error("撤销尚未生效")
            return row
        except Exception as exc:
            raise Error("Bitget 撤单结果待确认", outcome_unknown=True) from exc

    def protect(self, q):
        pos = q.get("positionSide","BOTH").lower()
        side = q["side"].lower()
        long = side == "sell"
        if side not in {"sell","buy"} or pos not in {"both","long" if long else "short"}:
            raise Error("Bitget 保护方向与仓位不符")
        profit = q["type"].startswith("TAKE_PROFIT")
        mark = q["workingType"] == "MARK_PRICE"
        args = dict(**self.product, symbol=q["symbol"], clientOid=q.get("clientAlgoId"))
        if self.uta:
            prefix = "tp" if profit else "sl"
            args.update(type="tpsl", tpslMode="partial", qty=q["quantity"], side=side)
            if pos != "both":
                args["posSide"] = pos
            else:
                args["reduceOnly"] = "yes"
            args["takeProfit" if profit else "stopLoss"] = q["triggerPrice"]
            args[prefix+"TriggerBy"] = "mark" if mark else "market"
            args[prefix+"OrderType"] = "limit" if q.get("price") else "market"
            args[prefix+"LimitPrice"] = q.get("price")
        else:
            args.update(marginCoin="USDT", size=q["quantity"], planType="profit_plan" if profit else "loss_plan",
                        holdSide=pos if pos!="both" else ("buy" if long else "sell"),
                        triggerPrice=q["triggerPrice"], triggerType="mark_price" if mark else "fill_price",
                        executePrice=q.get("price","0"))
        return self.call(self.order+("place-strategy-order" if self.uta else "place-tpsl-order"), args, write=True)

    def plans(self, q):
        args = dict(**self.product, symbol=q.get("symbol"), orderId=q.get("algoId"), clientOid=q.get("clientAlgoId"))
        if self.uta:
            args["type"] = "tpsl"
        else:
            args["planType"] = "profit_loss"
        rows = self.pages(self.order+("unfilled-strategy-orders" if self.uta else "orders-plan-pending"),
                          args, "list" if self.uta else "entrustedList")
        result = []
        for r in rows:
            if args["orderId"] and str(r["orderId"]) != str(args["orderId"]):
                continue
            if args["clientOid"] and r.get("clientOid") != args["clientOid"]:
                continue
            pos = r.get("posSide","").lower()
            long = pos == "long" if pos in {"long","short"} else r["side"] == "sell"
            dual = pos in {"long","short"} and r.get("posMode") != "one_way_mode" and str(r.get("reduceOnly")).lower() != "yes"
            for profit in (False, True):
                prefix = "tp" if profit else "sl"
                if self.uta:
                    trigger = r.get("takeProfit" if profit else "stopLoss")
                    if not trigger or _number(trigger) <= 0:
                        continue
                    mark = r.get(prefix+"TriggerBy") == "mark"
                    limit = r.get(prefix+"OrderType") == "limit"
                else:
                    if profit != ("profit" in r["planType"]):
                        continue
                    trigger = r["triggerPrice"]
                    mark = r["triggerType"] == "mark_price"
                    limit = _number(r.get("executePrice") or 0) > 0
                qty = r.get("qty" if self.uta else "size")
                result.append(dict(algoId=str(r["orderId"]), symbol=r["symbol"].upper(), clientAlgoId=r.get("clientOid"),
                                   type=("TAKE_PROFIT" if profit else "STOP")+("" if limit else "_MARKET"),
                                   side="SELL" if long else "BUY", positionSide=pos.upper() if dual else "BOTH",
                                   quantity=qty or "0", triggerPrice=trigger, reduceOnly=not dual,
                                   closePosition=not qty or _number(qty)==0, algoStatus="NEW",
                                   workingType="MARK_PRICE" if mark else "CONTRACT_PRICE"))
        return result

    def cancel_plan(self, q):
        rows = self.plans(q)
        if len(rows) != 1:
            raise Error("Bitget 保护单身份不唯一或不存在")
        if self.uta:
            self.call(self.order+"cancel-strategy-order", {"orderId":q["algoId"]}, write=True)
        else:
            result = self.call(self.order+"cancel-plan-order", dict(**self.product, symbol=rows[0]["symbol"],
                               marginCoin="USDT", orderIdList=[{"orderId":q["algoId"]}]), write=True)
            if result.get("failureList") or not any(str(x["orderId"])==str(q["algoId"]) for x in result["successList"]):
                raise Error("Bitget 条件单撤单待确认", outcome_unknown=True)
        return {"algoId":q["algoId"]}
