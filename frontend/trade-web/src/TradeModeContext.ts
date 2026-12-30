import { createContext, useContext } from "react";
import { tradeApiFor, type TradeApiClient, type TradeApiMode } from "./lib/tradeApi";

export const TradeModeContext = createContext<TradeApiMode>("ordinary");

export function useTradeMode(): TradeApiMode {
  return useContext(TradeModeContext);
}

export function useTradeApi(): TradeApiClient {
  return tradeApiFor(useContext(TradeModeContext));
}
