import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Trade, Emotion, Strategy, UserPreferences } from "../types";
import { 
  X, 
  Plus, 
  ShieldAlert, 
  TrendingUp, 
  Briefcase, 
  Activity, 
  Smile, 
  CheckCircle, 
  Edit3, 
  Save, 
  Target, 
  BadgeAlert,
  Sliders,
  Scale,
  FileText,
  Clock,
  Heart,
  Sparkles
} from "lucide-react";

interface QuickTradeHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  trades: Trade[];
  strategies: Strategy[];
  onAddTrade: (trade: Omit<Trade, "id" | "userId">) => Promise<void>;
  onCloseTrade: (tradeId: string, exitPrice: number, exitDate: string, exitEmotion: Emotion) => Promise<void>;
  onUpdateTrade: (tradeId: string, updates: Partial<Trade>) => Promise<void>;
  user?: UserPreferences;
}

type ModalTab = "add" | "edit" | "close";

export default function QuickTradeHubModal({
  isOpen,
  onClose,
  trades,
  strategies,
  onAddTrade,
  onCloseTrade,
  onUpdateTrade,
  user
}: QuickTradeHubModalProps) {
  const [activeTab, setActiveTabInner] = useState<ModalTab>("add");

  // Filter only active open positions
  const activeTrades = trades.filter(t => t.status === "active");

  // Tab 1: New Trade State
  const [symbol, setSymbol] = useState<string>("");
  const [type, setType] = useState<"LONG" | "SHORT">("LONG");
  const [entryPrice, setEntryPrice] = useState<string>("");
  const [quantity, setQuantity] = useState<string>("");
  const [customSL, setCustomSL] = useState<string>("");
  const [customTP, setCustomTP] = useState<string>("");
  const [entryDate, setEntryDate] = useState<string>(
    new Date().toISOString().substring(0, 16)
  );
  const [emotion, setEmotion] = useState<Emotion>("Calm");
  const [strategyId, setStrategyId] = useState<string>("none");
  const [notes, setNotes] = useState<string>("");
  const [tradeType, setTradeType] = useState<"intraday" | "swing" | "fno" | "investor">("swing");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Autocomplete suggestions state
  const [suggestions, setSuggestions] = useState<Array<{
    symbol: string;
    name: string;
    exch: string;
    type: string;
  }>>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Autocomplete debounced search lookup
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
          setSuggestions(data.slice(0, 5));
        }
      } catch (err) {
        console.error("Error searching tickers in Quick Hub:", err);
      }
    }, 350);

    return () => clearTimeout(delayDebounce);
  }, [symbol]);

  // Synchronize dynamic default style when user opens modal
  useEffect(() => {
    if (isOpen && user?.traderType) {
      setTradeType(user.traderType);
    }
  }, [isOpen, user]);

  // Auto-calculate suggested stop loss and target based on entry price and tradeType to guide the user (dynamically optimized by trading style!)
  useEffect(() => {
    if (entryPrice) {
      const price = parseFloat(entryPrice);
      if (!isNaN(price)) {
        const isLong = type === "LONG";
        let slFactor = 0.015; // default 1.5% stop loss (swing)
        let tpFactor = 0.03;  // default 3% profit target (swing)

        if (tradeType === "intraday") {
          slFactor = 0.01;  // tighter intraday Stop Loss (1%)
          tpFactor = 0.02;  // dynamic intraday target (2%)
        } else if (tradeType === "fno") {
          slFactor = 0.08;  // F&O is highly volatile - wider 8% option stop
          tpFactor = 0.25;  // 25% target for highly leveraged options
        } else if (tradeType === "swing") {
          slFactor = 0.05;  // Swing 5% Stop
          tpFactor = 0.15;  // Swing 15% Target
        } else if (tradeType === "investor") {
          slFactor = 0.15;  // Loose 15% stop loss for investing
          tpFactor = 0.50;  // 50% target threshold
        }

        const calculatedSL = isLong ? price * (1 - slFactor) : price * (1 + slFactor);
        const calculatedTP = isLong ? price * (1 + tpFactor) : price * (1 - tpFactor);
        
        setCustomSL(calculatedSL.toFixed(2));
        setCustomTP(calculatedTP.toFixed(2));
      }
    } else {
      setCustomSL("");
      setCustomTP("");
    }
  }, [entryPrice, type, tradeType]);

  // Tab 2: Edit State (specific position selected for revision)
  const [editingTradeId, setEditingTradeId] = useState<string | null>(null);
  const [editPriceSL, setEditPriceSL] = useState<string>("");
  const [editPriceTP, setEditPriceTP] = useState<string>("");
  const [editQuantity, setEditQuantity] = useState<string>("");
  const [editNotes, setEditNotes] = useState<string>("");
  const [isUpdating, setIsUpdating] = useState(false);

  // Multiple Targets states (Tab 1: Log Trade)
  const [isMultipleTargets, setIsMultipleTargets] = useState<boolean>(false);
  const [t1Price, setT1Price] = useState<string>("");
  const [t1Qty, setT1Qty] = useState<string>("");
  const [t2Price, setT2Price] = useState<string>("");
  const [t2Qty, setT2Qty] = useState<string>("");
  const [t3Price, setT3Price] = useState<string>("");
  const [t3Qty, setT3Qty] = useState<string>("");

  // Multiple Targets states (Tab 2: Edit Trade)
  const [editIsMultipleTargets, setEditIsMultipleTargets] = useState<boolean>(false);
  const [editT1Price, setEditT1Price] = useState<string>("");
  const [editT1Qty, setEditT1Qty] = useState<string>("");
  const [editT2Price, setEditT2Price] = useState<string>("");
  const [editT2Qty, setEditT2Qty] = useState<string>("");
  const [editT3Price, setEditT3Price] = useState<string>("");
  const [editT3Qty, setEditT3Qty] = useState<string>("");

  const handleToggleMultipleTargets = () => {
    if (tradeType !== "swing") {
      setIsMultipleTargets(false);
      return;
    }
    const nextVal = !isMultipleTargets;
    setIsMultipleTargets(nextVal);
    
    if (nextVal) {
      const price = parseFloat(entryPrice);
      const qty = parseFloat(quantity);
      const isLong = type === "LONG";

      if (!isNaN(price)) {
        setT1Price((isLong ? price * 1.02 : price * 0.98).toFixed(2));
        setT2Price((isLong ? price * 1.045 : price * 0.955).toFixed(2));
        setT3Price((isLong ? price * 1.07 : price * 0.93).toFixed(2));
      }
      if (!isNaN(qty)) {
        const q1 = Math.round(qty * 0.5);
        const q2 = Math.round(qty * 0.3);
        const q3 = qty - q1 - q2;
        setT1Qty(q1.toString());
        setT2Qty(q2.toString());
        setT3Qty(q3.toString());
      }
    }
  };

  const handleToggleEditMultipleTargets = () => {
    const editingTrade = activeTrades.find(t => t.id === editingTradeId);
    if (editingTrade && editingTrade.tradeType !== "swing") {
      setEditIsMultipleTargets(false);
      return;
    }
    const nextVal = !editIsMultipleTargets;
    setEditIsMultipleTargets(nextVal);
    
    if (nextVal) {
      const trade = activeTrades.find(t => t.id === editingTradeId);
      if (trade) {
        const price = trade.entryPrice;
        const qty = parseFloat(editQuantity) || trade.quantity;
        const isLong = trade.type === "LONG";
        
        setEditT1Price((isLong ? price * 1.02 : price * 0.98).toFixed(2));
        setEditT2Price((isLong ? price * 1.045 : price * 0.955).toFixed(2));
        setEditT3Price((isLong ? price * 1.07 : price * 0.93).toFixed(2));
        
        const q1 = Math.round(qty * 0.5);
        const q2 = Math.round(qty * 0.3);
        const q3 = qty - q1 - q2;
        setEditT1Qty(q1.toString());
        setEditT2Qty(q2.toString());
        setEditT3Qty(q3.toString());
      }
    }
  };

  // Auto-reset multiple targets configurations when tradeType is changed to non-swing
  useEffect(() => {
    if (tradeType !== "swing") {
      setIsMultipleTargets(false);
    }
  }, [tradeType]);

  // Auto-reset multiple targets in revision tab when targeting a non-swing trade
  useEffect(() => {
    if (editingTradeId) {
      const editingTrade = activeTrades.find(t => t.id === editingTradeId);
      if (editingTrade && editingTrade.tradeType !== "swing") {
        setEditIsMultipleTargets(false);
      }
    }
  }, [editingTradeId, activeTrades]);

  // Tab 3: Close State
  const [closingTradeId, setClosingTradeId] = useState<string | null>(null);
  const [closePrice, setClosePrice] = useState<string>("");
  const [closeDate, setCloseDate] = useState<string>(
    new Date().toISOString().substring(0, 16)
  );
  const [closeEmotion, setCloseEmotion] = useState<Emotion>("Calm");
  const [isClosing, setIsClosing] = useState(false);

  const emotionsList: Emotion[] = ["Calm", "Happy", "Confident", "Greedy", "Fearful", "Stressed", "Impulsive"];

  // Handle setting Edit form parameters when clicking a trade
  const selectTradeForEdit = (trade: Trade) => {
    setEditingTradeId(trade.id);
    setEditQuantity(trade.quantity.toString());
    setEditNotes(trade.notes || "");
    
    // Read custom sl or compute default
    const isLong = trade.type === "LONG";
    const defaultSL = isLong ? trade.entryPrice * 0.985 : trade.entryPrice * 1.015;
    const defaultTP = isLong ? trade.entryPrice * 1.03 : trade.entryPrice * 0.97;
    
    setEditPriceSL(trade.stopLoss?.toString() || defaultSL.toFixed(2));
    
    if (trade.isMultipleTargets && trade.targets && trade.targets.length >= 3) {
      setEditIsMultipleTargets(true);
      setEditT1Price(trade.targets[0].price.toString());
      setEditT1Qty(trade.targets[0].quantity.toString());
      setEditT2Price(trade.targets[1].price.toString());
      setEditT2Qty(trade.targets[1].quantity.toString());
      setEditT3Price(trade.targets[2].price.toString());
      setEditT3Qty(trade.targets[2].quantity.toString());
      setEditPriceTP("");
    } else {
      setEditIsMultipleTargets(false);
      setEditPriceTP(trade.target?.toString() || defaultTP.toFixed(2));
      setEditT1Price("");
      setEditT1Qty("");
      setEditT2Price("");
      setEditT2Qty("");
      setEditT3Price("");
      setEditT3Qty("");
    }
  };

  // Handle setting Close form parameters
  const selectTradeForClose = (trade: Trade) => {
    setClosingTradeId(trade.id);
    
    // Prefill stable price (approximate dynamic change)
    const isLong = trade.type === "LONG";
    const simulatedChangePercent = (trade.id.charCodeAt(trade.id.length - 1) % 5 - 2) * 0.4 + 0.3;
    const approxMark = trade.entryPrice * (1 + (isLong ? simulatedChangePercent : -simulatedChangePercent) / 100);
    
    setClosePrice(approxMark.toFixed(2));
    setCloseEmotion("Calm");
  };

  const handleCreateTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!symbol || !entryPrice || !quantity) {
      alert("Please provide Symbol, Entry Price, and Quantity.");
      return;
    }

    try {
      setIsSubmitting(true);
      const price = parseFloat(entryPrice);
      const qty = parseFloat(quantity);
      
      const payload: Omit<Trade, "id" | "userId"> = {
        symbol: symbol.toUpperCase(),
        type,
        entryPrice: price,
        quantity: qty,
        entryDate: new Date(entryDate).toISOString(),
        status: "active",
        emotion,
        strategyId,
        notes,
        tags: ["hub-quick-log"],
        indicators: [],
        capitalDeployed: price * qty,
        tradeType,
      };

      if (customSL) {
        payload.stopLoss = parseFloat(customSL);
      }

      if (isMultipleTargets) {
        const t1p = parseFloat(t1Price) || price;
        const t1q = parseFloat(t1Qty) || 0;
        const t2p = parseFloat(t2Price) || price;
        const t2q = parseFloat(t2Qty) || 0;
        const t3p = parseFloat(t3Price) || price;
        const t3q = parseFloat(t3Qty) || 0;

        payload.isMultipleTargets = true;
        payload.targets = [
          { price: t1p, quantity: t1q },
          { price: t2p, quantity: t2q },
          { price: t3p, quantity: t3q }
        ];

        const totalTargetQty = t1q + t2q + t3q;
        if (totalTargetQty > 0) {
          payload.target = parseFloat(((t1p * t1q + t2p * t2q + t3p * t3q) / totalTargetQty).toFixed(2));
        } else {
          payload.target = t1p;
        }
      } else if (customTP) {
        payload.target = parseFloat(customTP);
      }

      await onAddTrade(payload);

      // success reset
      setSymbol("");
      setEntryPrice("");
      setQuantity("");
      setCustomSL("");
      setCustomTP("");
      setNotes("");
      setIsMultipleTargets(false);
      setT1Price("");
      setT1Qty("");
      setT2Price("");
      setT2Qty("");
      setT3Price("");
      setT3Qty("");
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveRevisions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTradeId) return;

    try {
      setIsUpdating(true);
      const updates: Partial<Trade> = {};
      
      if (editPriceSL) updates.stopLoss = parseFloat(editPriceSL);
      
      const qty = editQuantity ? parseFloat(editQuantity) : 0;
      updates.quantity = qty;
      
      const targetTr = activeTrades.find(t => t.id === editingTradeId);
      if (targetTr) {
        updates.capitalDeployed = targetTr.entryPrice * qty;
      }

      if (editIsMultipleTargets) {
        const ep = targetTr ? targetTr.entryPrice : 0;
        const t1p = parseFloat(editT1Price) || ep;
        const t1q = parseFloat(editT1Qty) || 0;
        const t2p = parseFloat(editT2Price) || ep;
        const t2q = parseFloat(editT2Qty) || 0;
        const t3p = parseFloat(editT3Price) || ep;
        const t3q = parseFloat(editT3Qty) || 0;

        updates.isMultipleTargets = true;
        updates.targets = [
          { price: t1p, quantity: t1q },
          { price: t2p, quantity: t2q },
          { price: t3p, quantity: t3q }
        ];

        const totalTargetQty = t1q + t2q + t3q;
        if (totalTargetQty > 0) {
          updates.target = parseFloat(((t1p * t1q + t2p * t2q + t3p * t3q) / totalTargetQty).toFixed(2));
        } else {
          updates.target = t1p;
        }
      } else {
        updates.isMultipleTargets = false;
        updates.targets = [];
        if (editPriceTP) updates.target = parseFloat(editPriceTP);
      }
      updates.notes = editNotes;

      await onUpdateTrade(editingTradeId, updates);
      setEditingTradeId(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleExecuteClose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!closingTradeId || !closePrice) return;

    try {
      setIsClosing(true);
      await onCloseTrade(
        closingTradeId,
        parseFloat(closePrice),
        new Date(closeDate).toISOString(),
        closeEmotion
      );
      setClosingTradeId(null);
      onClose(); // close parent modal
    } catch (err) {
      console.error(err);
    } finally {
      setIsClosing(false);
    }
  };

  // Live Risk-to-Reward Ratio calculation
  const calculateRR = () => {
    const entry = parseFloat(entryPrice);
    const stop = parseFloat(customSL);
    const tgt = parseFloat(customTP);
    if (!isNaN(entry) && !isNaN(stop) && !isNaN(tgt)) {
      const isLong = type === "LONG";
      const risk = isLong ? entry - stop : stop - entry;
      const reward = isLong ? tgt - entry : entry - tgt;
      if (risk > 0) {
        return (reward / risk).toFixed(2);
      }
    }
    return null;
  };

  const rrRatio = calculateRR();

  // Dynamic Capital Calculation
  const capitalEst = parseFloat(entryPrice) * parseFloat(quantity);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Dark overlay backdrop */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/85 backdrop-blur-md"
      />

      {/* Floating Panel Box */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 30 }}
        className="relative w-full max-w-xl bg-white dark:bg-[#0c0d12] border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] text-slate-800 dark:text-gray-100 transition-all duration-300 font-sans"
      >
        {/* Superior Header UI with dynamic log counters */}
        <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 hover:from-indigo-700 hover:to-violet-600 text-white flex items-center justify-center font-black text-sm sm:text-lg shadow-md shadow-indigo-500/10">
              ⚡
            </div>
            <div>
              <h3 className="text-xs sm:text-base font-black text-slate-900 dark:text-white leading-tight flex items-center gap-1.5 sm:gap-2">
                Trade Log Terminal
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/30 text-[9.5px] text-indigo-600 dark:text-indigo-400 font-semibold border border-indigo-100 dark:border-indigo-950/50">
                  <Activity className="h-2.5 w-2.5" />
                  {activeTrades.length} Active Positions
                </span>
              </h3>
              <p className="text-[9.5px] sm:text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 font-medium leading-normal">
                Log fresh execution patterns, slide triggers, or settle existing positions.
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 sm:p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-705 text-slate-500 dark:text-slate-400 transition cursor-pointer border border-slate-200/45 dark:border-slate-700/50"
          >
            <X className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </button>
        </div>

        {/* Tab Selection Row - Redesigned to be custom pill pills */}
        <div className="flex border-b border-slate-100 dark:border-slate-850 p-1.5 sm:p-2 bg-slate-50/50 dark:bg-slate-950/20 gap-1.5 sm:gap-2 shrink-0">
          <button
            onClick={() => { setActiveTabInner("add"); setEditingTradeId(null); setClosingTradeId(null); }}
            className={`flex-1 flex items-center justify-center gap-1 sm:gap-1.5 py-2 sm:py-2.5 text-[9px] sm:text-[11px] font-black uppercase tracking-wider rounded-xl transition-all duration-200 cursor-pointer ${
              activeTab === "add"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-md font-black"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/50 dark:hover:bg-slate-900/30"
            }`}
          >
            <Plus className="h-3 w-3 sm:h-3.5 sm:w-3.5 stroke-[2.5px]" /> Log Position
          </button>
          <button
            onClick={() => { setActiveTabInner("edit"); setEditingTradeId(null); setClosingTradeId(null); }}
            className={`flex-1 flex items-center justify-center gap-1 sm:gap-1.5 py-2 sm:py-2.5 text-[9px] sm:text-[11px] font-black uppercase tracking-wider rounded-xl transition-all duration-200 cursor-pointer ${
              activeTab === "edit"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-md font-black"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/50 dark:hover:bg-slate-900/30"
            }`}
          >
            <Sliders className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> Revise SL / TP
          </button>
          <button
            onClick={() => { setActiveTabInner("close"); setEditingTradeId(null); setClosingTradeId(null); }}
            className={`flex-1 flex items-center justify-center gap-1 sm:gap-1.5 py-2 sm:py-2.5 text-[9px] sm:text-[11px] font-black uppercase tracking-wider rounded-xl transition-all duration-200 cursor-pointer ${
              activeTab === "close"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-md font-black"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/50 dark:hover:bg-slate-900/30"
            }`}
          >
            <BadgeAlert className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> Settle Exit
          </button>
        </div>

        {/* Scrollable Container Form */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 sm:space-y-5 flex-1 no-scrollbar text-xs">
          
          {/* TAB 1: ADD POSITION */}
          {activeTab === "add" && (
            <form onSubmit={handleCreateTrade} className="space-y-4">
              
              {/* Dual segment selector for BUY/SELL LONG/SHORT instead of boring drop down */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                <div className="relative">
                  <label className="block text-[8px] sm:text-[9.5px] uppercase tracking-wide sm:tracking-widest font-black text-slate-450 dark:text-slate-500 mb-1 sm:mb-1.5">
                    1. Trade Target Asset Setup
                  </label>
                  <input
                    type="text"
                    required
                    value={symbol}
                    onChange={(e) => {
                      setSymbol(e.target.value.toUpperCase());
                      setShowSuggestions(true);
                    }}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                    placeholder="e.g. BTCUSD, AAPL..."
                    className="w-full px-3 py-2.5 sm:px-4 sm:py-3 bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-slate-900 dark:text-white font-sans font-bold text-xs sm:text-sm tracking-wide transition placeholder:text-slate-400"
                  />
                  {showSuggestions && suggestions.length > 0 && (
                    <div className="absolute z-50 left-0 right-0 mt-1 max-h-56 overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl divide-y divide-slate-100 dark:divide-slate-800">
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
                  <label className="block text-[8px] sm:text-[9.5px] uppercase tracking-wide sm:tracking-widest font-black text-slate-450 dark:text-slate-500 mb-1 sm:mb-1.5">
                    2. Position Direction
                  </label>
                  <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200/55 dark:border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => setType("LONG")}
                      className={`py-1.5 sm:py-2 text-[9.5px] sm:text-[10.5px] font-black uppercase tracking-wider rounded-lg transition-all ${
                        type === "LONG"
                          ? "bg-white text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 shadow-sm"
                          : "text-slate-500"
                      }`}
                    >
                      🟢 BUY
                    </button>
                    <button
                      type="button"
                      onClick={() => setType("SHORT")}
                      className={`py-1.5 sm:py-2 text-[9.5px] sm:text-[10.5px] font-black uppercase tracking-wider rounded-lg transition-all ${
                        type === "SHORT"
                          ? "bg-white text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 shadow-sm"
                          : "text-slate-500"
                      }`}
                    >
                      🔴 SELL
                    </button>
                  </div>
                </div>
              </div>

              {/* Dynamic Entry block */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                <div>
                  <label className="block text-[8px] sm:text-[9.5px] uppercase tracking-wide sm:tracking-widest font-black text-slate-450 dark:text-slate-500 mb-1 sm:mb-1.5">
                    3. Entry price limit
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="any"
                      required
                      value={entryPrice}
                      onChange={(e) => setEntryPrice(e.target.value)}
                      placeholder="0.00"
                      className="w-full pl-6 pr-3 py-2.5 sm:pl-7 sm:pr-4 sm:py-3 bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-slate-900 dark:text-white font-mono font-bold text-xs sm:text-sm transition"
                    />
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs sm:text-sm">₹</span>
                  </div>
                </div>
                <div>
                  <label className="block text-[8px] sm:text-[9.5px] uppercase tracking-wide sm:tracking-widest font-black text-slate-450 dark:text-slate-500 mb-1 sm:mb-1.5">
                    4. Contracts Size / qty
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="e.g. 100"
                    className="w-full px-3 py-2.5 sm:px-4 sm:py-3 bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-slate-900 dark:text-white font-mono font-bold text-xs sm:text-sm transition"
                  />
                </div>
              </div>

              {/* ESTIMATED CAPITAL FLAG */}
              {!isNaN(capitalEst) && capitalEst > 0 && (
                <div className="p-2.5 sm:p-3.5 bg-indigo-50/50 dark:bg-indigo-950/10 border border-indigo-100/50 dark:border-indigo-950/25 rounded-2xl flex items-center justify-between text-[10px] sm:text-[11px] transition-all">
                  <div className="flex items-center gap-1.5 sm:gap-2 text-indigo-600 dark:text-indigo-400 font-medium">
                    <Briefcase className="h-3.5 sm:h-4 w-3.5 sm:w-4" />
                    <span>Calculated Position Cost:</span>
                  </div>
                  <strong className="font-mono text-xs sm:text-sm text-indigo-700 dark:text-indigo-300">
                    ₹{capitalEst.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </strong>
                </div>
              )}

              {/* Dynamic Trading Style Guard & Risk Calculator (Instantly optimized by selected Style) */}
              <div className={`p-4 rounded-2xl border transition-all ${
                tradeType === "intraday" 
                  ? "bg-amber-500/5 dark:bg-amber-950/20 border-amber-500/20" 
                  : tradeType === "fno"
                    ? "bg-rose-500/5 dark:bg-rose-950/20 border-rose-500/20"
                    : tradeType === "swing"
                      ? "bg-indigo-500/5 dark:bg-indigo-950/20 border-indigo-500/20"
                      : "bg-emerald-500/5 dark:bg-emerald-950/20 border-emerald-500/20"
              }`}>
                <div className="flex items-center gap-1.5 mb-2">
                  <Sparkles className={`h-4 w-4 shrink-0 ${
                    tradeType === "intraday"
                      ? "text-amber-500"
                      : tradeType === "fno"
                        ? "text-rose-500"
                        : tradeType === "swing"
                          ? "text-indigo-500"
                          : "text-emerald-500"
                  }`} />
                  <span className={`text-[10px] font-black uppercase tracking-wider ${
                    tradeType === "intraday"
                      ? "text-amber-600 dark:text-amber-400"
                      : tradeType === "fno"
                        ? "text-rose-600 dark:text-rose-400"
                        : tradeType === "swing"
                          ? "text-indigo-600 dark:text-indigo-400"
                          : "text-emerald-600 dark:text-emerald-400"
                  }`}>
                    {tradeType === "intraday" && "⚡ Intraday Scalping Guard"}
                    {tradeType === "fno" && "🔥 Extreme Leverage Shield (F&O)"}
                    {tradeType === "swing" && "📈 Swing Multi-Day Buffer"}
                    {tradeType === "investor" && "💎 Investor Accumulation Gauge"}
                  </span>
                </div>
                
                <p className="text-[10px] text-slate-505 dark:text-slate-400 leading-relaxed mb-2">
                  {tradeType === "intraday" && "Intraday requests high focus & speed. Average holding time is hours. Keep sizes small (<10%) and close all positions before market bells to protect from opening overnight gaps."}
                  {tradeType === "fno" && "F&O derivatives are sensitive to theta decay and high volatility. High risk sizing limit (5%) is strictly monitored to prevent unexpected black swan blowouts."}
                  {tradeType === "swing" && "Swing strategies hold positions across 2-15 days to capture clean momentum trends. We recommend giving your stop-loss wider breathing room (e.g. 5.0%)."}
                  {tradeType === "investor" && "Long-term investment. Built for value consolidation over average 1-5 year horizons. Relies on fundamental quality. Stop loses are relaxed or deactivated."}
                </p>

                {/* Sizing Check */}
                {!isNaN(capitalEst) && capitalEst > 0 && user?.capital && (
                  <div className="flex items-center justify-between text-[9.5px] border-t border-slate-200/50 dark:border-slate-800/50 pt-2 mt-2">
                    <span className="text-slate-400">Position Sizing Status:</span>
                    {(() => {
                      const totalCapital = user.capital;
                      const maxPct = tradeType === "intraday" ? 0.10 : tradeType === "fno" ? 0.05 : tradeType === "swing" ? 0.20 : 0.15;
                      const sizeInPct = capitalEst / totalCapital;
                      
                      const isOverLimit = sizeInPct > maxPct;

                      return (
                        <div className="flex items-center gap-1.5 text-right font-semibold">
                          <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${
                            isOverLimit 
                              ? "bg-rose-100 text-rose-700 dark:bg-rose-950/30 dark:text-rose-450" 
                              : "bg-emerald-100 text-emerald-750 dark:bg-emerald-950/30 dark:text-emerald-450"
                          }`}>
                            {isOverLimit ? "⚠️ Oversized" : "✓ Approved Size"}
                          </span>
                          <span className={`${isOverLimit ? "text-rose-500 font-extrabold" : "text-slate-550"}`}>
                            {(sizeInPct * 100).toFixed(1)}% of capital (Max: {(maxPct * 100).toFixed(0)}%)
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
              {/* SL TP REVISIONS WRAPPED DIRECTLY FOR ADD FORM */}
              <div className="bg-slate-5 bg-gradient-to-br from-slate-50 to-slate-100/30 dark:from-slate-950/40 dark:to-slate-950/10 p-3.5 sm:p-5 border border-slate-200/70 dark:border-slate-850 rounded-2xl space-y-3 sm:space-y-4">
                <span className="text-[9px] sm:text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4 text-amber-500" /> 
                  Slippage Risk Parameters (Custom SL / TP)
                </span>
                
                {/* Dynamic exit parameter controls adapted for trade preferences (swing fno or intraday) */}
                {tradeType === "swing" ? (
                  <>
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 items-center">
                      <div>
                        <label className="block text-[8px] sm:text-[9px] font-black uppercase text-slate-450 dark:text-slate-500 tracking-wider mb-1 sm:mb-1.5">
                          🔻 Stop Loss limit (Price SL)
                        </label>
                        <input
                          type="number"
                          step="any"
                          value={customSL}
                          onChange={(e) => setCustomSL(e.target.value)}
                          placeholder="Suggested automatic"
                          className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-rose-600 dark:text-rose-400 font-mono font-bold text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[8px] sm:text-[9px] font-black uppercase text-slate-450 dark:text-slate-500 tracking-wider mb-1 sm:mb-1.5 flex justify-between items-center">
                          <span>🎯 Profit Target Style</span>
                        </label>
                        <button
                          type="button"
                          onClick={handleToggleMultipleTargets}
                          className={`w-full py-2 sm:py-2.5 text-[9.5px] font-black uppercase rounded-xl transition-all tracking-wider flex items-center justify-center gap-1 ${
                            isMultipleTargets 
                              ? "bg-indigo-600 text-white shadow-sm hover:bg-indigo-500 cursor-pointer" 
                              : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-300 cursor-pointer"
                          }`}
                        >
                          {isMultipleTargets ? "🎯 Split Matrix (T1/T2/T3)" : "🎯 Single Limit (TP)"}
                        </button>
                      </div>
                    </div>

                    {isMultipleTargets ? (
                      <div className="space-y-3 pt-2.5 border-t border-slate-200/40 dark:border-slate-800/40">
                        <p className="text-[9.5px] text-slate-450 font-medium leading-relaxed">
                          Scale out at predefined exit levels. The sum of target quantities should equal the parent contract quantity ({quantity || "0"}).
                        </p>
                        
                        <div className="grid grid-cols-3 gap-2.5">
                          {/* T1 */}
                          <div className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800/80 rounded-xl space-y-1.5 shadow-sm">
                            <span className="text-[8px] font-black text-slate-450 uppercase tracking-wider block">T1 Target Price</span>
                            <input
                              type="number"
                              step="any"
                              required
                              value={t1Price}
                              onChange={(e) => setT1Price(e.target.value)}
                              className="w-full text-xs font-mono font-black text-emerald-600 dark:text-emerald-400 bg-transparent outline-none border-b border-slate-100 dark:border-slate-800 pb-0.5"
                            />
                            <span className="text-[8px] font-black text-slate-450 uppercase tracking-wider block mt-1.5">T1 Quantity</span>
                            <input
                              type="number"
                              step="any"
                              required
                              value={t1Qty}
                              onChange={(e) => setT1Qty(e.target.value)}
                              className="w-full text-xs font-mono font-bold text-slate-700 dark:text-slate-300 bg-transparent outline-none"
                            />
                          </div>

                          {/* T2 */}
                          <div className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800/80 rounded-xl space-y-1.5 shadow-sm">
                            <span className="text-[8px] font-black text-slate-450 uppercase tracking-wider block">T2 Target Price</span>
                            <input
                              type="number"
                              step="any"
                              required
                              value={t2Price}
                              onChange={(e) => setT2Price(e.target.value)}
                              className="w-full text-xs font-mono font-black text-emerald-600 dark:text-emerald-400 bg-transparent outline-none border-b border-slate-100 dark:border-slate-800 pb-0.5"
                            />
                            <span className="text-[8px] font-black text-slate-450 uppercase tracking-wider block mt-1.5">T2 Quantity</span>
                            <input
                              type="number"
                              step="any"
                              required
                              value={t2Qty}
                              onChange={(e) => setT2Qty(e.target.value)}
                              className="w-full text-xs font-mono font-bold text-slate-700 dark:text-slate-300 bg-transparent outline-none"
                            />
                          </div>

                          {/* T3 */}
                          <div className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800/80 rounded-xl space-y-1.5 shadow-sm">
                            <span className="text-[8px] font-black text-slate-450 uppercase tracking-wider block">T3 Target Price</span>
                            <input
                              type="number"
                              step="any"
                              required
                              value={t3Price}
                              onChange={(e) => setT3Price(e.target.value)}
                              className="w-full text-xs font-mono font-black text-emerald-600 dark:text-emerald-400 bg-transparent outline-none border-b border-slate-100 dark:border-slate-800 pb-0.5"
                            />
                            <span className="text-[8px] font-black text-slate-450 uppercase tracking-wider block mt-1.5">T3 Quantity</span>
                            <input
                              type="number"
                              step="any"
                              required
                              value={t3Qty}
                              onChange={(e) => setT3Qty(e.target.value)}
                              className="w-full text-xs font-mono font-bold text-slate-700 dark:text-slate-300 bg-transparent outline-none"
                            />
                          </div>
                        </div>

                        {quantity && (
                          <div className="flex items-center justify-between text-[9.5px] p-2 bg-slate-100/50 dark:bg-slate-900/40 rounded-lg">
                            <span className="text-slate-500 font-bold">Total Splitted Allocation:</span>
                            <strong className={`font-mono font-bold ${(parseFloat(t1Qty || "0") + parseFloat(t2Qty || "0") + parseFloat(t3Qty || "0")) === parseFloat(quantity) ? "text-emerald-600" : "text-rose-500"}`}>
                              {(parseFloat(t1Qty || "0") + parseFloat(t2Qty || "0") + parseFloat(t3Qty || "0"))} / {quantity} allocated
                            </strong>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1">
                        <div>
                          <label className="block text-[8px] sm:text-[9px] font-black uppercase text-slate-450 dark:text-slate-500 tracking-wider mb-1 sm:mb-1.5">
                            🎯 Target Profit limit (Price TP)
                          </label>
                          <input
                            type="number"
                            step="any"
                            value={customTP}
                            onChange={(e) => setCustomTP(e.target.value)}
                            placeholder="Suggested automatic"
                            className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-emerald-600 dark:text-emerald-400 font-mono font-bold text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:gap-4 items-center">
                    <div>
                      <label className="block text-[8px] sm:text-[9px] font-black uppercase text-slate-450 dark:text-slate-500 tracking-wider mb-1 sm:mb-1.5">
                        🔻 Stop Loss limit (Price SL)
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={customSL}
                        onChange={(e) => setCustomSL(e.target.value)}
                        placeholder="Suggested automatic"
                        className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-rose-600 dark:text-rose-400 font-mono font-bold text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[8px] sm:text-[9px] font-black uppercase text-slate-450 dark:text-slate-500 tracking-wider mb-1 sm:mb-1.5">
                        🎯 Target Profit limit (Price TP)
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={customTP}
                        onChange={(e) => setCustomTP(e.target.value)}
                        placeholder="Suggested automatic"
                        className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-emerald-600 dark:text-emerald-400 font-mono font-bold text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* Risk to Reward Ratio text formatting indicator */}
                {rrRatio && (
                  <div className="mt-2 text-center text-[9.5px] sm:text-[10.5px] py-1 sm:py-1.5 px-2.5 sm:px-3 rounded-lg flex items-center justify-between bg-slate-100/60 dark:bg-slate-950/50 border border-slate-200/40 dark:border-slate-850">
                    <span className="text-slate-500 dark:text-slate-400 font-semibold flex items-center gap-1">
                      <Scale className="h-3.5 w-3.5" /> Risk-to-Reward Ratio:
                    </span>
                    <span className={`font-black tracking-wide px-1.5 py-0.5 rounded ${
                      parseFloat(rrRatio) >= 2 
                        ? "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20" 
                        : parseFloat(rrRatio) >= 1
                          ? "text-amber-600 bg-amber-50 dark:bg-amber-950/20"
                          : "text-rose-600 bg-rose-50 dark:bg-rose-950/20"
                    }`}>
                      1 : {rrRatio} {parseFloat(rrRatio) >= 2.0 ? "🔥 (Excellent)" : parseFloat(rrRatio) >= 1.0 ? "👍 (Optimized)" : "⚠️ (High Risk)"}
                    </span>
                  </div>
                )}
              </div>

              {/* Playbook strategy classification & sub-types */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                <div>
                  <label className="block text-[8px] sm:text-[9.5px] uppercase tracking-wide sm:tracking-widest font-black text-slate-450 dark:text-slate-500 mb-1 sm:mb-1.5">
                    5. Strategy Setup Preset
                  </label>
                  <select
                    value={strategyId}
                    onChange={(e) => setStrategyId(e.target.value)}
                    className="w-full px-3 py-2 sm:px-3.5 sm:py-3 bg-slate-100/50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl focus:border-indigo-500 dark:text-slate-200 font-semibold text-xs sm:text-sm outline-none"
                  >
                    <option value="none">No strategy preset</option>
                    {strategies.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[8px] sm:text-[9.5px] uppercase tracking-wide sm:tracking-widest font-black text-slate-450 dark:text-slate-500 mb-1 sm:mb-1.5">
                    6. Execution Class Type
                  </label>
                  <select
                    value={tradeType}
                    onChange={(e) => setTradeType(e.target.value as any)}
                    className="w-full px-3 py-2 sm:px-3.5 sm:py-3 bg-slate-100/50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl focus:border-indigo-500 dark:text-slate-200 font-semibold text-xs sm:text-sm outline-none"
                  >
                    <option value="swing">Swing trade (Multi-day)</option>
                    <option value="intraday">Intraday (Fast scalability)</option>
                    <option value="fno">F&O Derivatives (Hedging)</option>
                    <option value="investor">Long-Term (Compound wealth)</option>
                  </select>
                </div>
              </div>

              {/* Emotions and dates */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                <div>
                  <label className="block text-[8px] sm:text-[9.5px] uppercase tracking-wide sm:tracking-widest font-black text-slate-450 dark:text-slate-500 mb-1 sm:mb-1.5">
                    7. Context Emotional Mood
                  </label>
                  <select
                    value={emotion}
                    onChange={(e) => setEmotion(e.target.value as Emotion)}
                    className="w-full px-3 py-2 sm:px-3.5 sm:py-3 bg-slate-100/50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl focus:border-indigo-500 dark:text-slate-200 font-semibold text-xs sm:text-sm outline-none"
                  >
                    {emotionsList.map((e) => (
                      <option key={e} value={e}>
                        {e} Mindset Mood
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[8px] sm:text-[9.5px] uppercase tracking-wide sm:tracking-widest font-black text-slate-450 dark:text-slate-500 mb-1 sm:mb-1.5">
                    8. Timestamp Calendar
                  </label>
                  <input
                    type="datetime-local"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 bg-slate-100/50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl focus:border-indigo-500 dark:text-slate-200 font-semibold text-xs sm:text-sm outline-none animate-none"
                  />
                </div>
              </div>

              {/* Note documentation box */}
              <div>
                <label className="block text-[8px] sm:text-[9.5px] uppercase tracking-wide sm:tracking-widest font-black text-slate-450 dark:text-slate-500 mb-1 sm:mb-1.5">
                  9. Playbook Execution Notes & Analysis
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Review indicators, fundaments supporting this log..."
                  rows={2}
                  className="w-full px-3 py-2 sm:px-4 sm:py-3 bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-slate-900 dark:text-white text-xs sm:text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 py-2.5 sm:py-3.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 active:scale-[0.98] text-white font-black uppercase text-xs sm:text-sm tracking-wider rounded-xl sm:rounded-2xl shadow-lg shadow-indigo-500/20 transition cursor-pointer flex items-center justify-center gap-2 border border-white/5"
              >
                {isSubmitting ? (
                  <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <>
                    <CheckCircle className="h-4 sm:h-4.5 w-4 sm:w-4.5" />
                    Commit Transaction log
                  </>
                )}
              </button>
            </form>
          )}

          {/* TAB 2: REVISE STOP LOSS & TARGETS / EDIT TRADE */}
          {activeTab === "edit" && (
            <div className="space-y-4">
              {!editingTradeId ? (
                <div className="space-y-3.5">
                  <span className="text-[9px] sm:text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                    Choose asset to revise parameters & stop losses:
                  </span>
                  {activeTrades.length === 0 ? (
                    <div className="text-center py-10 text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                      No active exposure available to revise.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:gap-3">
                      {activeTrades.map((trade) => {
                        return (
                          <button
                            key={trade.id}
                            type="button"
                            onClick={() => selectTradeForEdit(trade)}
                            className="bg-slate-55 hover:bg-slate-100/50 dark:bg-slate-900/20 dark:hover:bg-slate-900/55 border border-slate-200/80 dark:border-slate-800/80 p-3 sm:p-4 rounded-xl sm:rounded-2xl text-left flex justify-between items-center transition cursor-pointer group"
                          >
                            <div>
                              <div className="flex items-center gap-1.5 sm:gap-2">
                                <span className="font-sans font-black text-slate-950 dark:text-white text-sm sm:text-base leading-none tracking-wide">{trade.symbol}</span>
                                <span className={`text-[8px] sm:text-[8.5px] px-1.5 sm:px-2 py-0.5 rounded font-black uppercase tracking-wider ${trade.type === "LONG" ? "bg-emerald-55/10 text-emerald-600 dark:text-emerald-400" : "bg-rose-55/10 text-rose-600 dark:text-rose-455"}`}>
                                  {trade.type}
                                </span>
                              </div>
                              <span className="text-[9px] sm:text-[10px] text-slate-400 mt-1.5 sm:mt-2 block font-medium">
                                Cost/Entry: <strong className="font-mono text-slate-700 dark:text-slate-300 font-black">₹{trade.entryPrice.toLocaleString()}</strong> • Vol: <strong className="font-mono text-slate-700 dark:text-slate-300 font-black">{trade.quantity}</strong>
                              </span>
                            </div>
                            <div className="flex items-center gap-2 sm:gap-4">
                              <div className="text-right flex flex-col font-mono text-[9px] sm:text-[10px] space-y-0.5">
                                <span className="text-rose-550 dark:text-rose-400 font-black">SL: ₹{trade.stopLoss || "Default"}</span>
                                <span className="text-emerald-550 dark:text-emerald-400 font-black">TP: ₹{trade.target || "Default"}</span>
                              </div>
                              <div className="p-1.5 sm:p-2 rounded-lg bg-slate-100 dark:bg-slate-800/70 group-hover:bg-indigo-600 group-hover:text-white transition-all text-slate-400 dark:text-slate-500">
                                <Edit3 className="h-3.5 sm:h-4 w-3.5 sm:w-4" />
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSaveRevisions} className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-2.5">
                    <span className="font-black text-slate-900 dark:text-white text-sm flex items-center gap-1.5">
                      ✏️ Revising Limits for <strong className="text-indigo-600 dark:text-indigo-400">{activeTrades.find(t => t.id === editingTradeId)?.symbol}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingTradeId(null)}
                      className="text-[11px] font-black text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      ← Back to list
                    </button>
                  </div>

                  {/* SL / TP CONTROLS CONTAINER */}
                  <div className="bg-slate-5 bg-gradient-to-br from-slate-50 to-slate-100/30 dark:from-slate-950/40 dark:to-slate-950/10 p-3.5 sm:p-5 border border-slate-200/70 dark:border-slate-850 rounded-2xl space-y-3 sm:space-y-4">
                    <span className="text-[9px] sm:text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider flex items-center gap-1.5">
                      <ShieldAlert className="h-4 w-4 text-amber-500" /> 
                      Risk Control Parameters (SL & TP Levels)
                    </span>

                    {activeTrades.find(t => t.id === editingTradeId)?.tradeType === "swing" ? (
                      <>
                        <div className="grid grid-cols-2 gap-3 sm:gap-4 items-center">
                          <div>
                            <label className="block text-[8px] sm:text-[9px] font-black uppercase text-rose-500 tracking-wider mb-1 sm:mb-1.5">
                              🔻 Stop Loss limit (Price SL)
                            </label>
                            <input
                              type="number"
                              step="any"
                              required
                              value={editPriceSL}
                              onChange={(e) => setEditPriceSL(e.target.value)}
                              className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-rose-600 dark:text-rose-400 font-mono font-bold text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[8px] sm:text-[9.5px] font-black uppercase text-slate-450 dark:text-slate-400 tracking-wider mb-1 sm:mb-1.5 flex justify-between items-center">
                              <span>🎯 Profit Target Style</span>
                            </label>
                            <button
                              type="button"
                              onClick={handleToggleEditMultipleTargets}
                              className={`w-full py-2.5 sm:py-2.5 text-[9.5px] font-black uppercase rounded-xl transition-all tracking-wider flex items-center justify-center gap-1 ${
                                editIsMultipleTargets 
                                  ? "bg-indigo-600 text-white shadow-sm hover:bg-indigo-500 cursor-pointer" 
                                  : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-300 cursor-pointer"
                              }`}
                            >
                              {editIsMultipleTargets ? "🎯 Split Matrix (T1/T2/T3)" : "🎯 Single Limit (TP)"}
                            </button>
                          </div>
                        </div>

                        {editIsMultipleTargets ? (
                          <div className="space-y-3 pt-2.5 border-t border-slate-200/40 dark:border-slate-800/40">
                            <p className="text-[9.5px] text-slate-400 font-medium leading-relaxed">
                              Scale out at predefined exit levels. The sum of target quantities should equal the parent contract quantity ({editQuantity || "0"}).
                            </p>
                            
                            <div className="grid grid-cols-3 gap-2.5">
                              {/* T1 */}
                              <div className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800/80 rounded-xl space-y-1.5 shadow-sm">
                                <span className="text-[8px] font-black text-slate-400 uppercase tracking-wider block">T1 Target Price</span>
                                <input
                                  type="number"
                                  step="any"
                                  required
                                  value={editT1Price}
                                  onChange={(e) => setEditT1Price(e.target.value)}
                                  className="w-full text-xs font-mono font-black text-emerald-600 dark:text-emerald-400 bg-transparent outline-none border-b border-slate-100 dark:border-slate-800 pb-0.5"
                                />
                                <span className="text-[8px] font-black text-slate-400 uppercase tracking-wider block mt-1.5">T1 Quantity</span>
                                <input
                                  type="number"
                                  step="any"
                                  required
                                  value={editT1Qty}
                                  onChange={(e) => setEditT1Qty(e.target.value)}
                                  className="w-full text-xs font-mono font-bold text-slate-700 dark:text-slate-300 bg-transparent outline-none"
                                />
                              </div>

                              {/* T2 */}
                              <div className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800/80 rounded-xl space-y-1.5 shadow-sm">
                                <span className="text-[8px] font-black text-slate-400 uppercase tracking-wider block">T2 Target Price</span>
                                <input
                                  type="number"
                                  step="any"
                                  required
                                  value={editT2Price}
                                  onChange={(e) => setEditT2Price(e.target.value)}
                                  className="w-full text-xs font-mono font-black text-emerald-600 dark:text-emerald-400 bg-transparent outline-none border-b border-slate-100 dark:border-slate-800 pb-0.5"
                                />
                                <span className="text-[8px] font-black text-slate-400 uppercase tracking-wider block mt-1.5">T2 Quantity</span>
                                <input
                                  type="number"
                                  step="any"
                                  required
                                  value={editT2Qty}
                                  onChange={(e) => setEditT2Qty(e.target.value)}
                                  className="w-full text-xs font-mono font-bold text-slate-700 dark:text-slate-300 bg-transparent outline-none"
                                />
                              </div>

                              {/* T3 */}
                              <div className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800/80 rounded-xl space-y-1.5 shadow-sm">
                                <span className="text-[8px] font-black text-slate-400 uppercase tracking-wider block">T3 Target Price</span>
                                <input
                                  type="number"
                                  step="any"
                                  required
                                  value={editT3Price}
                                  onChange={(e) => setEditT3Price(e.target.value)}
                                  className="w-full text-xs font-mono font-black text-emerald-600 dark:text-emerald-400 bg-transparent outline-none border-b border-slate-100 dark:border-slate-800 pb-0.5"
                                />
                                <span className="text-[8px] font-black text-slate-400 uppercase tracking-wider block mt-1.5">T3 Quantity</span>
                                <input
                                  type="number"
                                  step="any"
                                  required
                                  value={editT3Qty}
                                  onChange={(e) => setEditT3Qty(e.target.value)}
                                  className="w-full text-xs font-mono font-bold text-slate-700 dark:text-slate-300 bg-transparent outline-none"
                                />
                              </div>
                            </div>

                            {editQuantity && (
                              <div className="flex items-center justify-between text-[9.5px] p-2 bg-slate-100/50 dark:bg-slate-900/40 rounded-lg">
                                <span className="text-slate-500 font-bold">Total Splitted Allocation:</span>
                                <strong className={`font-mono font-bold ${(parseFloat(editT1Qty || "0") + parseFloat(editT2Qty || "0") + parseFloat(editT3Qty || "0")) === parseFloat(editQuantity) ? "text-emerald-600" : "text-rose-500"}`}>
                                  {(parseFloat(editT1Qty || "0") + parseFloat(editT2Qty || "0") + parseFloat(editT3Qty || "0"))} / {editQuantity} allocated
                                </strong>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1">
                            <div>
                              <label className="block text-[8px] sm:text-[9.5px] font-bold text-slate-450 dark:text-slate-500 mb-1 sm:mb-1.5">
                                🎯 Target Profit limit (Price TP)
                              </label>
                              <input
                                type="number"
                                step="any"
                                required
                                value={editPriceTP}
                                onChange={(e) => setEditPriceTP(e.target.value)}
                                className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl font-mono text-emerald-600 dark:text-emerald-400 font-extrabold outline-none focus:ring-1 focus:ring-emerald-500 focus:outline-none text-xs sm:text-sm"
                              />
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="grid grid-cols-2 gap-3 sm:gap-4 items-center">
                        <div>
                          <label className="block text-[8px] sm:text-[9px] font-black uppercase text-rose-500 tracking-wider mb-1 sm:mb-1.5">
                            🔻 Stop Loss limit (Price SL)
                          </label>
                          <input
                            type="number"
                            step="any"
                            required
                            value={editPriceSL}
                            onChange={(e) => setEditPriceSL(e.target.value)}
                            className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-rose-600 dark:text-rose-455 font-mono font-bold text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[8px] sm:text-[9.5px] font-bold text-slate-450 dark:text-slate-500 mb-1 sm:mb-1.5">
                            🎯 Target Profit limit (Price TP)
                          </label>
                          <input
                            type="number"
                            step="any"
                            required
                            value={editPriceTP}
                            onChange={(e) => setEditPriceTP(e.target.value)}
                            className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl font-mono text-emerald-600 dark:text-emerald-400 font-extrabold outline-none focus:ring-1 focus:ring-emerald-500 focus:outline-none text-xs sm:text-sm"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Contract volume edit */}
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                    <div>
                      <label className="block text-[8px] sm:text-[9.5px] uppercase tracking-wide sm:tracking-widest font-black text-slate-450 dark:text-slate-500 mb-1 sm:mb-1.5">
                        Commit Quantity Size
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={editQuantity}
                        onChange={(e) => setEditQuantity(e.target.value)}
                        className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-mono font-bold text-xs sm:text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[8px] sm:text-[9.5px] uppercase tracking-wide sm:tracking-widest font-black text-slate-450 dark:text-slate-500 mb-1 sm:mb-1.5">
                        Revise Playbook Notes
                      </label>
                      <input
                        type="text"
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        placeholder="Criteria changes details..."
                        className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-slate-900 dark:text-white text-xs sm:text-sm"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isUpdating}
                    className="w-full py-2.5 sm:py-3.5 bg-slate-900 hover:bg-slate-950 dark:bg-white dark:text-slate-950 font-black uppercase text-xs sm:text-sm tracking-wider rounded-xl shadow transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isUpdating ? (
                      <span className="h-4 w-4 border-2 border-slate-500 border-t-transparent rounded-full animate-spin"></span>
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        Apply Parameter Revisions
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* TAB 3: CLOSE ACTIVE POSITION */}
          {activeTab === "close" && (
            <div className="space-y-4">
              {!closingTradeId ? (
                <div className="space-y-3.5">
                  <span className="text-[9px] sm:text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                    Select an active exposure to execute exit settle:
                  </span>
                  {activeTrades.length === 0 ? (
                    <div className="text-center py-10 text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                      No active positions open to settle.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:gap-3">
                      {activeTrades.map((trade) => {
                        return (
                          <button
                            key={trade.id}
                            type="button"
                            onClick={() => selectTradeForClose(trade)}
                            className="bg-slate-50 hover:bg-rose-500/5 dark:bg-[#0e1116] dark:hover:bg-rose-950/10 border border-slate-150 dark:border-slate-850 hover:border-rose-500/20 p-3 sm:p-4.5 rounded-xl sm:rounded-2xl text-left flex justify-between items-center transition cursor-pointer group"
                          >
                            <div>
                              <div className="flex items-center gap-1.5 sm:gap-2">
                                <span className="font-sans font-black dark:text-white text-sm sm:text-base leading-none">{trade.symbol}</span>
                                <span className={`text-[8px] sm:text-[8.5px] px-1.5 sm:px-2 py-0.5 rounded font-bold uppercase tracking-wider ${trade.type === "LONG" ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20" : "bg-rose-50 text-rose-600 dark:bg-rose-950/20"}`}>
                                  {trade.type}
                                </span>
                              </div>
                              <span className="text-[9px] sm:text-[10px] text-slate-450 mt-1 sm:mt-1.5 block">
                                Entry: <strong className="font-mono text-slate-900 dark:text-slate-200 font-bold">₹{trade.entryPrice.toLocaleString()}</strong> • Contracts: <strong className="font-mono text-slate-900 dark:text-slate-200 font-bold">{trade.quantity}</strong>
                              </span>
                            </div>
                            <span className="px-2.5 py-1.5 sm:px-3.5 sm:py-2 bg-rose-600 text-white font-black text-[9px] sm:text-[10px] uppercase rounded-lg sm:rounded-xl border border-rose-500 hover:bg-rose-700 transition shadow shadow-rose-500/10 group-hover:scale-105 duration-200">
                              Settle Sells
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleExecuteClose} className="space-y-3.5 sm:space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-2">
                    <span className="font-black text-rose-600 dark:text-rose-400 text-xs sm:text-sm flex items-center gap-1.5">
                      ❌ Settling Exit for {activeTrades.find(t => t.id === closingTradeId)?.symbol}
                    </span>
                    <button
                      type="button"
                      onClick={() => setClosingTradeId(null)}
                      className="text-[9.5px] sm:text-[10.5px] font-black text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      ← Settle position instead
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                    <div>
                      <label className="block text-[8px] sm:text-[9.5px] uppercase tracking-wide sm:tracking-widest font-black text-slate-450 dark:text-slate-500 mb-1 sm:mb-1.5">
                        Exit Price Target (₹ / INR)
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={closePrice}
                        onChange={(e) => setClosePrice(e.target.value)}
                        placeholder="0.00"
                        className="w-full px-3 py-2 sm:px-3.5 sm:py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-rose-500 font-mono text-slate-900 dark:text-white font-black text-xs sm:text-sm outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[8px] sm:text-[9.5px] uppercase tracking-wide sm:tracking-widest font-black text-slate-450 dark:text-slate-500 mb-1 sm:mb-1.5">
                        Exit Emotional State
                      </label>
                      <select
                        value={closeEmotion}
                        onChange={(e) => setCloseEmotion(e.target.value as Emotion)}
                        className="w-full px-3 py-2 sm:px-3.5 sm:py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:border-rose-500 dark:text-slate-200 font-semibold text-xs sm:text-sm outline-none"
                      >
                        {emotionsList.map((e) => (
                          <option key={e} value={e}>
                            {e} State
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[8px] sm:text-[9.5px] uppercase tracking-wide sm:tracking-widest font-black text-slate-450 dark:text-slate-500 mb-1 sm:mb-1.5">
                      Exit Logger Timestamp
                    </label>
                    <input
                      type="datetime-local"
                      value={closeDate}
                      onChange={(e) => setCloseDate(e.target.value)}
                      className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:border-rose-500 dark:text-slate-200 font-semibold text-xs sm:text-sm outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isClosing}
                    className="w-full py-2.5 sm:py-3.5 bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white font-black uppercase text-xs sm:text-sm tracking-wider rounded-xl sm:rounded-2xl shadow transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isClosing ? (
                      <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    ) : (
                      <>
                        <BadgeAlert className="h-4 sm:h-4.5 w-4 sm:w-4.5 animate-pulse" />
                        Execute Settle & Liquidate
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          )}

        </div>
      </motion.div>
    </div>
  );
}
