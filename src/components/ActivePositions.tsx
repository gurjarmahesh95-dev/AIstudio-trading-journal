import { useState, useEffect } from "react";
import { Trade, Emotion, Strategy } from "../types";
import { 
  Plus, 
  Trash2, 
  Briefcase, 
  Tag, 
  Activity, 
  Smile, 
  X, 
  CheckCircle, 
  DollarSign, 
  Share2,
  ListFilter,
  BarChart2,
  Calendar,
  RefreshCw,
  TrendingUp
} from "lucide-react";

interface ActivePositionsProps {
  userId: string;
  isDemo: boolean;
  trades: Trade[];
  strategies: Strategy[];
  onAddTrade: (trade: Omit<Trade, "id" | "userId">) => Promise<void>;
  onCloseTrade: (tradeId: string, exitPrice: number, exitDate: string, exitEmotion: Emotion) => Promise<void>;
  onDeleteTrade: (tradeId: string) => Promise<void>;
  onTriggerQuickHub?: () => void;
}

export default function ActivePositions({
  userId,
  isDemo,
  trades,
  strategies,
  onAddTrade,
  onCloseTrade,
  onDeleteTrade,
  onTriggerQuickHub
}: ActivePositionsProps) {
  
  const activeTrades = trades.filter(t => t.status === "active");
  const closedTrades = trades.filter(t => t.status === "closed");
  const [activeTabSub, setActiveTabSub] = useState<"all" | "active" | "closed">("all");

  // Log Trade Form States
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [symbol, setSymbol] = useState<string>("");
  const [type, setType] = useState<"LONG" | "SHORT">("LONG");
  const [entryPrice, setEntryPrice] = useState<string>("");
  const [quantity, setQuantity] = useState<string>("");
  const [entryDate, setEntryDate] = useState<string>(
    new Date().toISOString().substring(0, 16) // default current local time
  );
  const [emotion, setEmotion] = useState<Emotion>("Calm");
  const [strategyId, setStrategyId] = useState<string>("none");
  const [notes, setNotes] = useState<string>("");
  const [tradeType, setTradeType] = useState<"intraday" | "swing" | "fno" | "investor">("swing");

  // CMP state cache
  const [cmpData, setCmpData] = useState<Record<string, {
    price: number | null;
    change: number;
    changePercent: number;
    currency: string;
    displayName: string;
  }>>({});
  const [loadingCmp, setLoadingCmp] = useState<boolean>(false);

  // Search autocomplete suggestions
  const [suggestions, setSuggestions] = useState<Array<{
    symbol: string;
    name: string;
    exch: string;
    type: string;
  }>>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Autocomplete debounced ticker lookup search
  useEffect(() => {
    if (!symbol) {
      setSuggestions([]);
      return;
    }
    const delayDebounce = setTimeout(async () => {
      try {
        const res = await fetch(`/api/cmp-search?q=${encodeURIComponent(symbol)}`);
        if (res.ok) {
          const data = await res.json();
          // Filter to avoid empty results or non-stock recommendations
          setSuggestions(data.slice(0, 5));
        }
      } catch (err) {
        console.error("Error searching tickers:", err);
      }
    }, 350);

    return () => clearTimeout(delayDebounce);
  }, [symbol]);

  const fetchActiveCmp = async () => {
    if (activeTrades.length === 0) return;
    setLoadingCmp(true);
    const symbols = Array.from(new Set(activeTrades.map(t => t.symbol.toUpperCase()))).join(",");
    try {
      const res = await fetch(`/api/cmp?symbols=${encodeURIComponent(symbols)}`);
      if (res.ok) {
        const data = await res.json();
        setCmpData(prev => ({ ...prev, ...data }));
      }
    } catch (err) {
      console.error("Failed to fetch CMP quotes:", err);
    } finally {
      setLoadingCmp(false);
    }
  };

  // Poll current market prices every 15 seconds for active exposures, and fetch on mount
  useEffect(() => {
    fetchActiveCmp();
    const interval = setInterval(fetchActiveCmp, 20000);
    return () => clearInterval(interval);
  }, [trades.length]);

  // Indicators selection
  const standardIndicators = ["RSI", "EMA-20", "EMA-200", "MACD", "VWAP", "Bollinger Bands", "Fibonacci", "Support/Resistance"];
  const [selectedIndicators, setSelectedIndicators] = useState<string[]>([]);
  
  // Custom Tags logic
  const [tagInput, setTagInput] = useState<string>("");
  const [tags, setTags] = useState<string[]>([]);

  // Exit/Close Trade Modal states
  const [closingTrade, setClosingTrade] = useState<Trade | null>(null);
  const [exitPrice, setExitPrice] = useState<string>("");
  const [exitDate, setExitDate] = useState<string>(
    new Date().toISOString().substring(0, 16)
  );
  const [exitEmotion, setExitEmotion] = useState<Emotion>("Calm");

  const emotionsList: Emotion[] = ["Calm", "Happy", "Confident", "Greedy", "Fearful", "Stressed", "Impulsive"];

  const handleAddTag = () => {
    const cleanTag = tagInput.trim().toLowerCase().replace("#", "");
    if (cleanTag && !tags.includes(cleanTag)) {
      setTags([...tags, cleanTag]);
    }
    setTagInput("");
  };

  const handleRemoveTag = (indexToRemove: number) => {
    setTags(tags.filter((_, idx) => idx !== indexToRemove));
  };

  const toggleIndicator = (ind: string) => {
    if (selectedIndicators.includes(ind)) {
      setSelectedIndicators(selectedIndicators.filter(i => i !== ind));
    } else {
      setSelectedIndicators([...selectedIndicators, ind]);
    }
  };

  const submitTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!symbol || !entryPrice || !quantity) {
      alert("Please fill in Symbol, Entry Price, and Quantity.");
      return;
    }

    const price = parseFloat(entryPrice);
    const qty = parseFloat(quantity);
    const cap = price * qty;
    
    await onAddTrade({
      symbol: symbol.toUpperCase(),
      type,
      entryPrice: price,
      quantity: qty,
      entryDate: new Date(entryDate).toISOString(),
      status: "active",
      emotion,
      strategyId,
      notes,
      tags,
      indicators: selectedIndicators,
      capitalDeployed: cap,
      tradeType
    });

    // Reset fields
    setSymbol("");
    setEntryPrice("");
    setQuantity("");
    setStrategyId("none");
    setNotes("");
    setTags([]);
    setSelectedIndicators([]);
    setShowAddForm(false);
  };

  const submitCloseTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!closingTrade || !exitPrice) return;

    const prc = parseFloat(exitPrice);
    await onCloseTrade(
      closingTrade.id,
      prc,
      new Date(exitDate).toISOString(),
      exitEmotion
    );

    // Reset Close State
    setClosingTrade(null);
    setExitPrice("");
  };

  const totalLivePnl = activeTrades.reduce((acc, trade) => {
    const cmpInfo = cmpData[trade.symbol.toUpperCase()];
    if (!cmpInfo || cmpInfo.price === null) return acc;
    const currPrice = cmpInfo.price;
    const livePnl = trade.type === "LONG"
      ? (currPrice - trade.entryPrice) * trade.quantity
      : (trade.entryPrice - currPrice) * trade.quantity;
    return acc + livePnl;
  }, 0);

  const totalActiveCapital = activeTrades.reduce((acc, t) => acc + t.capitalDeployed, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Top controls section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Briefcase className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            Active Capital Exposure
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Monitor and manage your currently open trades. Update logs, manage stops, and record exit emotional profiles.
          </p>
        </div>

        <button
          onClick={onTriggerQuickHub || (() => setShowAddForm(!showAddForm))}
          className="flex items-center justify-center gap-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-550 dark:bg-amber-500 dark:hover:bg-amber-600 text-white dark:text-slate-950 px-4.5 py-3 rounded-xl shadow-lg hover:scale-102 cursor-pointer transition-all duration-200"
        >
          <Plus className="h-4 w-4 stroke-[2.5px]" />
          Log New Trade
        </button>
      </div>

      {/* Grid: Form and/or Positions tables */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Form panel */}
        {showAddForm && (
          <div className="lg:col-span-12 bg-white/30 dark:bg-slate-950/40 backdrop-blur-xl p-6 rounded-3xl border border-white/40 dark:border-white/10 shadow-xl shadow-indigo-100/5 relative transition-all">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white border-b border-white/20 dark:border-slate-800 pb-3 mb-4">
              Enter New Trade Log
            </h3>
            
            <form onSubmit={submitTrade} className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              <div className="space-y-4">
                {/* Symbol & Direction */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="relative">
                    <label className="text-xs font-medium text-slate-500 block">Symbol / Ticker</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. AAPL, Reliance"
                      value={symbol}
                      onChange={(e) => {
                        setSymbol(e.target.value);
                        setShowSuggestions(true);
                      }}
                      onFocus={() => setShowSuggestions(true)}
                      onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                      className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 font-bold uppercase focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                    {showSuggestions && suggestions.length > 0 && (
                      <div className="absolute z-50 left-0 right-0 mt-1 max-h-56 overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl divide-y divide-slate-100 dark:divide-slate-800">
                        {suggestions.map((sug) => (
                          <button
                            key={sug.symbol}
                            type="button"
                            onClick={() => {
                              setSymbol(sug.symbol);
                              setShowSuggestions(false);
                            }}
                            className="w-full text-left p-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 block transition-colors cursor-pointer text-slate-900 dark:text-white"
                          >
                            <div className="flex justify-between items-center">
                              <span className="font-mono font-bold text-xs">{sug.symbol}</span>
                              <span className="text-[9px] text-slate-400 dark:text-slate-500 font-medium px-1 bg-slate-100 dark:bg-slate-800 rounded">{sug.exch}</span>
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">{sug.name}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 block">Direction</label>
                    <select
                      value={type}
                      onChange={(e) => setType(e.target.value as "LONG" | "SHORT")}
                      className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 font-bold focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    >
                      <option value="LONG">🟢 LONG (Buy)</option>
                      <option value="SHORT">🔴 SHORT (Sell)</option>
                    </select>
                  </div>
                </div>

                {/* Numbers */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-500 block">Price per Unit</label>
                    <input
                      type="number"
                      step="any"
                      required
                      placeholder="0.00"
                      value={entryPrice}
                      onChange={(e) => setEntryPrice(e.target.value)}
                      className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 block">Quantity / Volume</label>
                    <input
                      type="number"
                      step="any"
                      required
                      placeholder="0"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Entry Date */}
                <div>
                  <label className="text-xs font-medium text-slate-500 block">Entry Date & Time</label>
                  <input
                    type="datetime-local"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700"
                  />
                </div>

                {/* Connecting Strategy */}
                <div>
                  <label className="text-xs font-medium text-slate-500 block">Selected Strategy Mapping</label>
                  <select
                    value={strategyId}
                    onChange={(e) => setStrategyId(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-emerald-400 focus:outline-none mt-1"
                  >
                    <option value="none">No strategy map (Discretionary)</option>
                    {strategies.map(s => (
                      <option key={s.id} value={s.id}>{s.name} (Adherence)</option>
                    ))}
                  </select>
                </div>

                {/* Trade Type Selection */}
                <div>
                  <label className="text-xs font-medium text-slate-500 block">Trade Style Category</label>
                  <select
                    value={tradeType}
                    onChange={(e) => setTradeType(e.target.value as any)}
                    className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-emerald-400 focus:outline-none mt-1"
                  >
                    <option value="intraday">Intraday (Day trade)</option>
                    <option value="swing">Swing Trading</option>
                    <option value="fno">Futures & Options (FnO)</option>
                    <option value="investor">Long-Term Investment</option>
                  </select>
                </div>
              </div>

              {/* Middle column: Indicators & Tags */}
              <div className="space-y-4">
                {/* Standard Indicators chips checkboxes */}
                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1.5 flex items-center gap-1">
                    <Activity className="h-3 w-3 text-teal-600" />
                    Technical Indicator integration
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 max-h-[140px] overflow-y-auto p-1 bg-slate-50 dark:bg-slate-800/40 rounded-lg border border-slate-100">
                    {standardIndicators.map(ind => {
                      const isSelected = selectedIndicators.includes(ind);
                      return (
                        <button
                          key={ind}
                          type="button"
                          onClick={() => toggleIndicator(ind)}
                          className={`text-left text-[10px] p-1.5 rounded-lg border transition ${
                            isSelected 
                              ? "bg-teal-50 dark:bg-teal-950/20 border-teal-300 dark:border-teal-700 font-semibold text-teal-800 dark:text-teal-300"
                              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500"
                          }`}
                        >
                          {isSelected ? "✓ " : ""} {ind}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Tags selector */}
                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1 gap-1 flex items-center">
                    <Tag className="h-3 w-3 text-teal-600" />
                    Custom Tags (for breakdown)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="e.g. breakout, gapup"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddTag())}
                      className="text-xs p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-400 flex-1"
                    />
                    <button
                      type="button"
                      onClick={handleAddTag}
                      className="text-xs bg-slate-900 dark:bg-slate-800 text-white dark:text-slate-200 px-3 py-1.5 rounded-lg hover:bg-slate-800"
                    >
                      Hold
                    </button>
                  </div>
                  
                  {/* Tags list */}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {tags.map((tg, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1 text-[10px] font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/20 dark:text-indigo-300 px-2 py-0.5 rounded border border-indigo-100">
                        #{tg}
                        <button type="button" onClick={() => handleRemoveTag(idx)} className="text-slate-400 hover:text-slate-600">
                          <X className="h-2.5 w-2.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right column: Emotions & Notes */}
              <div className="space-y-4">
                {/* Emotion Selector */}
                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1 flex items-center gap-1">
                    <Smile className="h-3.5 w-3.5 text-teal-600" />
                    Entry Emotional State
                  </label>
                  <p className="text-[10px] text-slate-400 mb-2">My current head-space mood state while opening this trade</p>
                  
                  <div className="grid grid-cols-3 gap-1.5">
                    {emotionsList.map(emo => {
                      const isActive = emotion === emo;
                      return (
                        <button
                          key={emo}
                          type="button"
                          onClick={() => setEmotion(emo)}
                          className={`py-1.5 rounded-lg text-[10px] font-semibold border transition ${
                            isActive 
                              ? "bg-indigo-50 border-indigo-400 text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800" 
                              : "bg-white border-slate-200 text-slate-500 hover:text-slate-800 dark:bg-slate-900 dark:border-slate-800"
                          }`}
                        >
                          {emo}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Notes details */}
                <div>
                  <label className="text-xs font-medium text-slate-500 block">Notes & Setup Context</label>
                  <textarea
                    rows={3}
                    placeholder="Describe market setups, plan target-stop levels or specific details..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full text-xs p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                  />
                </div>

                <div className="pt-2 flex justify-end font-bold">
                  <button
                    type="submit"
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs py-2.5 sm:py-3.5 px-6 rounded-xl shadow-md cursor-pointer transition uppercase tracking-wider"
                  >
                    🚀 Trigger Capital Outflow
                  </button>
                </div>
              </div>

            </form>
          </div>
        )}

        {/* Closed Positions Trigger Closure Panel */}
        {closingTrade && (
          <div className="lg:col-span-12 bg-white/30 dark:bg-slate-950/40 backdrop-blur-xl p-6 rounded-3xl border border-indigo-500/20 shadow-xl transition-all">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-2 mb-4">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <CheckCircle className="h-4.5 w-4.5 text-indigo-505 dark:text-indigo-400" />
                Close Open Position: {closingTrade.symbol} ({closingTrade.type})
              </h3>
              <button onClick={() => setClosingTrade(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={submitCloseTrade} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
              <div>
                <label className="text-xs font-medium text-slate-500 block">Unit Exit Price</label>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="0.00"
                  value={exitPrice}
                  onChange={(e) => setExitPrice(e.target.value)}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-500 block">Exit Date & Time</label>
                <input
                  type="datetime-local"
                  required
                  value={exitDate}
                  onChange={(e) => setExitDate(e.target.value)}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-500 block">Exit Emotional State</label>
                <select
                  value={exitEmotion}
                  onChange={(e) => setExitEmotion(e.target.value as Emotion)}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700"
                >
                  {emotionsList.map(emo => (
                    <option key={emo} value={emo}>{emo}</option>
                  ))}
                </select>
              </div>

              <div>
                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs py-2.5 rounded-xl shadow transition"
                >
                  ✓ Close & Compute Realized PnL
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Positions display */}
        <div className="lg:col-span-12 bg-white/30 dark:bg-slate-950/40 backdrop-blur-xl rounded-3xl border border-white/40 dark:border-white/10 shadow-lg shadow-indigo-100/5 overflow-hidden">
          <div className="px-5 py-4 border-b border-white/20 dark:border-white/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <span className="text-xs font-bold text-slate-800 dark:text-white uppercase tracking-wider block">
              Positions Ledger ({trades.length})
            </span>
            <div className="flex bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl text-xs font-mono self-stretch sm:self-auto">
              {(["all", "active", "closed"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setActiveTabSub(mode)}
                  className={`px-3 py-1 text-center font-bold capitalize transition-all rounded-lg cursor-pointer ${
                    activeTabSub === mode
                      ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm"
                      : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  }`}
                >
                  {mode === "all" ? "All Trades" : mode === "active" ? "Active" : "Closed"}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 space-y-6">
            {/* Active trades section */}
            {(activeTabSub === "all" || activeTabSub === "active") && (
              <div>
                {/* Real-time Performance Desk Card */}
                {activeTrades.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
                    <div className="p-4 bg-indigo-50/50 dark:bg-indigo-950/25 border border-indigo-100/50 dark:border-indigo-900/45 rounded-2xl flex flex-col justify-between">
                      <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400">Total Floating Unrealized PnL</div>
                      <div className="mt-2.5 flex items-baseline gap-1.5">
                        <span className={`font-sans font-black text-xl sm:text-2xl ${totalLivePnl >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                          {totalLivePnl >= 0 ? "+" : "-"}₹{Math.abs(totalLivePnl).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                        {totalActiveCapital > 0 && (
                          <span className={`text-xs font-bold ${totalLivePnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                            ({totalLivePnl >= 0 ? "+" : ""}{((totalLivePnl / totalActiveCapital) * 100).toFixed(2)}%)
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="p-4 bg-slate-50/50 dark:bg-slate-900/35 border border-slate-250/30 dark:border-slate-800/40 rounded-2xl flex flex-col justify-between">
                      <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400">Total Capital Exposure Active</div>
                      <div className="mt-2.5">
                        <span className="font-sans font-black text-xl sm:text-2xl text-slate-900 dark:text-white">
                          ₹{totalActiveCapital.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                    <div className="p-4 bg-slate-50/50 dark:bg-slate-900/35 border border-slate-250/30 dark:border-slate-800/40 rounded-2xl flex flex-col justify-between relative overflow-hidden">
                      <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-450 flex items-center justify-between">
                        <span>Price Update Feed</span>
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      </div>
                      <div className="mt-2 text-xs flex justify-between items-center">
                        <span className="font-medium text-slate-400 dark:text-slate-400">
                          {loadingCmp ? "Querying tickers..." : "Live quotes synced"}
                        </span>
                        <button
                          onClick={fetchActiveCmp}
                          disabled={loadingCmp}
                          className="flex items-center gap-1 bg-white hover:bg-slate-150 dark:bg-slate-800 dark:hover:bg-slate-700 text-indigo-600 dark:text-indigo-400 rounded-lg py-1 px-2.5 font-bold shadow-sm transition border border-slate-100 dark:border-slate-700 cursor-pointer text-[10px]"
                        >
                          <RefreshCw className={`h-3 w-3 ${loadingCmp ? "animate-spin" : ""}`} />
                          Sync Now
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 mb-3 px-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-350 uppercase tracking-widest">Active Exposures ({activeTrades.length})</h4>
                </div>

                {activeTrades.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400 bg-white/20 dark:bg-slate-905/20 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center gap-2 mb-4">
                    <BarChart2 className="h-6 w-6 text-slate-300 animate-pulse" />
                    <p className="font-semibold text-slate-500">No active positions running</p>
                    <p className="text-[9.5px] text-slate-450">Enter a symbol above to log or purchase exposure.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800/80 mb-4 font-normal">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/40 text-slate-400 font-medium border-b border-slate-100 dark:border-slate-800">
                          <th className="p-3">Symbol</th>
                          <th className="p-3">Direction</th>
                          <th className="p-3">Entry Date</th>
                          <th className="p-3">Entry Price</th>
                          <th className="p-3">Quantity</th>
                          <th className="p-3">Live CMP</th>
                          <th className="p-3">Unrealized P/L</th>
                          <th className="p-3">SL / Target(s)</th>
                          <th className="p-3">Exposure Deployed</th>
                          <th className="p-3">Emotional Setup</th>
                          <th className="p-3">Indicators / Tags</th>
                          <th className="p-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {activeTrades.map(trade => {
                          const strategyName = strategies.find(s => s.id === trade.strategyId)?.name || "Discretionary";
                          const cmpInfo = cmpData[trade.symbol.toUpperCase()];
                          const currPrice = cmpInfo ? cmpInfo.price : null;
                          const livePnl = currPrice !== null
                            ? (trade.type === "LONG"
                              ? (currPrice - trade.entryPrice) * trade.quantity
                              : (trade.entryPrice - currPrice) * trade.quantity)
                            : 0;
                          const liveRoi = currPrice !== null ? (livePnl / trade.capitalDeployed) * 100 : 0;
                          
                          return (
                            <tr key={trade.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-810/20 transition-colors">
                              <td className="p-3 font-bold text-slate-900 dark:text-white">
                                <div>
                                  <span>{trade.symbol}</span>
                                  <span className="block text-[9px] text-slate-450 font-medium tracking-normal mt-0.5">{strategyName}</span>
                                </div>
                              </td>
                              <td className="p-3 font-bold">
                                {trade.type === "LONG" ? (
                                  <span className="text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-0.5">🟢 BUY</span>
                                ) : (
                                  <span className="text-red-500 inline-flex items-center gap-0.5">🔴 SELL</span>
                                )}
                              </td>
                              <td className="p-3 text-slate-500">
                                {new Date(trade.entryDate).toLocaleString(undefined, {
                                  month: "short",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit"
                                })}
                              </td>
                              <td className="p-3 font-mono font-medium text-slate-700 dark:text-slate-300">
                                ₹{trade.entryPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                              <td className="p-3 font-mono text-slate-700 dark:text-slate-300">
                                {trade.quantity}
                              </td>
                              <td className="p-3 font-mono font-medium">
                                {cmpInfo && currPrice !== null ? (
                                  <div>
                                    <span className="text-slate-900 dark:text-white font-extrabold text-xs">
                                      ₹{currPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </span>
                                    <span className={`block text-[9px] font-bold mt-0.5 ${
                                      cmpInfo.changePercent >= 0 
                                        ? "text-emerald-500" 
                                        : "text-rose-500"
                                    }`}>
                                      {cmpInfo.changePercent >= 0 ? "▲" : "▼"} {Math.abs(cmpInfo.changePercent).toFixed(2)}%
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-slate-400 dark:text-slate-500 animate-pulse text-[10px]">Fetching...</span>
                                )}
                              </td>
                              <td className="p-3 font-mono">
                                {cmpInfo && currPrice !== null ? (
                                  <div className={livePnl >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                                    <span className="font-extrabold text-xs">
                                      {livePnl >= 0 ? "+" : "-"}₹{Math.abs(livePnl).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </span>
                                    <span className="block text-[9px] font-extrabold">
                                      ({livePnl >= 0 ? "+" : ""}{liveRoi.toFixed(2)}%)
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-slate-400 text-[10px]">--</span>
                                )}
                              </td>
                              <td className="p-3 font-mono text-[10px] leading-relaxed">
                                <div className="text-rose-600 dark:text-rose-400 font-extrabold whitespace-nowrap">
                                  SL: ₹{trade.stopLoss?.toFixed(2) || "None"}
                                </div>
                                {trade.isMultipleTargets && trade.targets && trade.targets.length > 0 ? (
                                  <div className="mt-1 space-y-0.5 border-t border-slate-100 dark:border-slate-800 pt-1">
                                    <span className="font-extrabold text-[8px] uppercase text-indigo-500 dark:text-indigo-400 block tracking-wider">Targets Matrix:</span>
                                    {trade.targets.map((tgt, idx) => (
                                      <div key={idx} className="whitespace-nowrap text-slate-500 font-semibold animate-none">
                                        T{idx+1}: <span className="text-emerald-600 dark:text-emerald-400 font-bold">₹{tgt.price}</span> ({tgt.quantity} q)
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="text-emerald-600 dark:text-emerald-400 font-extrabold whitespace-nowrap">
                                    TP: ₹{trade.target?.toFixed(2) || "None"}
                                  </div>
                                )}
                              </td>
                              <td className="p-3 font-mono font-bold text-slate-900 dark:text-white">
                                ₹{trade.capitalDeployed.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                              </td>
                              <td className="p-3">
                                <span className="inline-flex items-center gap-1 font-semibold text-[10px] bg-indigo-50 border border-indigo-100 dark:bg-indigo-950/20 dark:border-indigo-905 dark:text-indigo-300 px-2.5 py-0.5 rounded-full">
                                  {trade.emotion}
                                </span>
                              </td>
                              <td className="p-3">
                                <div className="flex flex-wrap gap-1 max-w-[200px]">
                                  {trade.indicators.slice(0, 2).map(ind => (
                                    <span key={ind} className="bg-teal-50 text-teal-700 dark:bg-teal-950/20 dark:text-teal-300 border border-teal-100 text-[9px] px-1.5 py-0.1 rounded">
                                      {ind}
                                    </span>
                                  ))}
                                  {trade.tags.slice(0, 2).map(tg => (
                                    <span key={tg} className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 text-[9px] px-1.5 py-0.1 rounded">
                                      #{tg}
                                    </span>
                                  ))}
                                  {(trade.indicators.length > 2 || trade.tags.length > 2) && (
                                    <span className="text-[8px] text-slate-400 mt-0.5 font-bold">...</span>
                                  )}
                                </div>
                              </td>
                              <td className="p-3 text-right">
                                <div className="flex justify-end gap-2.5">
                                  <button
                                    onClick={() => {
                                      setClosingTrade(trade);
                                      setExitPrice(trade.entryPrice.toString());
                                    }}
                                    className="text-[10px] font-bold bg-white/50 hover:bg-white/70 dark:bg-white/10 dark:hover:bg-white/20 text-indigo-700 dark:text-indigo-400 border border-white/40 dark:border-white/10 px-2.5 py-1 rounded-lg cursor-pointer transition shadow-sm"
                                  >
                                    ✓ Exit Position
                                  </button>
                                  <button
                                    onClick={() => onDeleteTrade(trade.id)}
                                    className="text-red-400 hover:text-red-600 p-1"
                                    title="Delete Log"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Closed trades group */}
            {(activeTabSub === "all" || activeTabSub === "closed") && (
              <div>
                <div className="flex items-center gap-2 mb-3 px-1 pt-1">
                  <span className="h-2 w-2 rounded-full bg-slate-400 dark:bg-slate-600"></span>
                  <h4 className="text-xs font-bold text-slate-750 dark:text-slate-350 uppercase tracking-widest">Closed Positions History ({closedTrades.length})</h4>
                </div>

                {closedTrades.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400 bg-white/20 dark:bg-slate-905/20 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center gap-2">
                    <BarChart2 className="h-6 w-6 text-slate-300" />
                    <p className="font-semibold text-slate-500">No closed positions logged in history</p>
                    <p className="text-[9.5px] text-slate-450">Exit your active positions to populate the completed trades ledger.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800/85">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/40 text-slate-400 font-medium border-b border-slate-100 dark:border-slate-800">
                          <th className="p-3">Symbol</th>
                          <th className="p-3">Direction</th>
                          <th className="p-3">Hold Timeline</th>
                          <th className="p-3">Entry/Exit Prices</th>
                          <th className="p-3">PnL Realized</th>
                          <th className="p-3">ROI (%)</th>
                          <th className="p-3">Emotions</th>
                          <th className="p-3">Indicators / Tags</th>
                          <th className="p-3 text-right">Delete</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {closedTrades.map(trade => {
                          const strategyName = strategies.find(s => s.id === trade.strategyId)?.name || "Discretionary";
                          
                          return (
                            <tr key={trade.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-810/20 transition-colors">
                              <td className="p-3 font-bold text-slate-900 dark:text-white">
                                <div>
                                  <span>{trade.symbol}</span>
                                  <span className="block text-[9px] text-slate-400 font-medium tracking-normal mt-0.5">{strategyName}</span>
                                </div>
                              </td>
                              <td className="p-3 font-bold">
                                {trade.type === "LONG" ? (
                                  <span className="text-emerald-600 block">🟢 LONG</span>
                                ) : (
                                  <span className="text-rose-500 block">🔴 SHORT</span>
                                )}
                              </td>
                              <td className="p-3 text-slate-500">
                                <div className="flex flex-col text-[10px] leading-tight">
                                  <span>In: {new Date(trade.entryDate).toLocaleDateString()}</span>
                                  <span>Out: {trade.exitDate ? new Date(trade.exitDate).toLocaleDateString() : "-"}</span>
                                </div>
                              </td>
                              <td className="p-3 font-mono">
                                <div className="text-[10px] text-slate-505 flex flex-col">
                                  <span>In: ₹{trade.entryPrice.toFixed(2)}</span>
                                  <span>Out: ₹{trade.exitPrice?.toFixed(2)}</span>
                                </div>
                              </td>
                              <td className="p-3">
                                <span className={`font-bold font-mono text-xs ${
                                  (trade.pnl || 0) >= 0 ? "text-emerald-500" : "text-rose-500"
                                }`}>
                                  {(trade.pnl || 0) >= 0 ? "+" : ""}₹{(trade.pnl || 0).toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                                </span>
                              </td>
                              <td className="p-3">
                                <span className={`font-bold font-mono ${(trade.roi || 0) >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                                  {(trade.roi || 0) >= 0 ? "+" : ""}{(trade.roi || 0).toFixed(1)}%
                                </span>
                              </td>
                              <td className="p-3">
                                <div className="flex flex-col gap-0.5">
                                  <span className="inline-block text-[9px] font-bold text-slate-500">In: {trade.emotion}</span>
                                  <span className="inline-block text-[9px] font-bold text-teal-600 dark:text-teal-400">Out: {trade.exitEmotion || "Calm"}</span>
                                </div>
                              </td>
                              <td className="p-3">
                                <div className="flex flex-wrap gap-1 max-w-[200px]">
                                  {trade.indicators.slice(0, 2).map(ind => (
                                    <span key={ind} className="bg-teal-50 text-teal-700 dark:bg-teal-950/20 dark:text-teal-300 border border-teal-100 text-[9px] px-1.5 py-0.1 rounded">
                                      {ind}
                                    </span>
                                  ))}
                                  {trade.tags.slice(0, 2).map(tg => (
                                    <span key={tg} className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 text-[9px] px-1.5 py-0.1 rounded">
                                      #{tg}
                                    </span>
                                  ))}
                                </div>
                              </td>
                              <td className="p-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => onDeleteTrade(trade.id)}
                                  className="text-red-400 hover:text-red-600 p-1"
                                  title="Delete Log"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
