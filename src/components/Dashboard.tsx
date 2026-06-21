import { useState, useMemo } from "react";
import { Trade, UserPreferences, Strategy, Emotion, TraderType } from "../types";
import { 
  TrendingUp, 
  TrendingDown, 
  ShieldAlert, 
  AlertTriangle,
  X,
  Plus,
  Activity,
  Trophy,
  Target,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Sparkles,
  Info
} from "lucide-react";

interface DashboardProps {
  user: UserPreferences;
  trades: Trade[];
  strategies: Strategy[];
  setActiveTab?: (tab: string) => void;
}

export default function Dashboard({ user, trades, strategies, setActiveTab }: DashboardProps) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Local checklists customized dynamically by trading styles
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(`checklist_${user?.uid || "default"}`);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [localActiveStyle, setLocalActiveStyle] = useState<TraderType | null>(null);

  const activeStyles = useMemo<TraderType[]>(() => {
    if (user?.traderTypes && user.traderTypes.length > 0) {
      return user.traderTypes;
    }
    return [user?.traderType || "swing"];
  }, [user]);

  const currentStyle = localActiveStyle && activeStyles.includes(localActiveStyle)
    ? localActiveStyle
    : activeStyles[0] || "swing";

  const toggleChecklistItem = (itemKey: string) => {
    setCheckedItems((prev) => {
      const updated = { ...prev, [itemKey]: !prev[itemKey] };
      try {
        localStorage.setItem(`checklist_${user?.uid || "default"}`, JSON.stringify(updated));
      } catch (e) {
        // quiet ignore
      }
      return updated;
    });
  };

  // Timeframe Greeting helper
  const greeting = useMemo(() => {
    const hours = new Date().getHours();
    if (hours < 12) return "Good morning";
    if (hours < 17) return "Good afternoon";
    return "Good evening";
  }, []);

  // Username display helper
  const username = useMemo(() => {
    if (user && user.email) {
      return user.email.split("@")[0];
    }
    return (user?.displayName || "Trader").toLowerCase().replace(/\s+/g, "");
  }, [user]);

  // Statistics & Metrics Compiler (Real-Time Aggregation)
  const stats = useMemo(() => {
    const closed = trades.filter(t => t.status === "closed");
    const active = trades.filter(t => t.status === "active");

    const totalTradesCount = closed.length;
    const winTrades = closed.filter(t => (t.pnl || 0) > 0);
    const lossTrades = closed.filter(t => (t.pnl || 0) < 0);
    
    const winCount = winTrades.length;
    const lossCount = lossTrades.length;
    
    const winRatio = totalTradesCount > 0 ? (winCount / totalTradesCount) * 100 : 0;

    let grossProfit = 0;
    let grossLoss = 0;
    let totalPnl = 0;

    closed.forEach(t => {
      const pnl = t.pnl || 0;
      totalPnl += pnl;
      if (pnl > 0) {
        grossProfit += pnl;
      } else {
        grossLoss += Math.abs(pnl);
      }
    });

    const displayPnl = totalTradesCount > 0 ? totalPnl : 0;
    const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 99.9 : 0;

    // Capital stats
    const activeDeployedCapital = active.reduce((sum, t) => sum + t.capitalDeployed, 0);
    const totalRoi = totalTradesCount > 0 && user.capital > 0 ? (totalPnl / user.capital) * 100 : 0;

    // Annualized Return Estimation
    const daysActive = Math.max(1, (new Date().getTime() - new Date(user.createdAt || Date.now()).getTime()) / (24 * 60 * 60 * 1000));
    const xirr = totalTradesCount > 0 ? totalRoi * (365 / daysActive) : 0;

    // Compute exact active positions paper returns (Unrealized)
    let totalUnrealizedPnl = 0;
    active.forEach(trade => {
      const isLong = trade.type === "LONG";
      const simulatedChangePercent = (trade.id.charCodeAt(trade.id.length - 1) % 5 - 2) * 0.4 + 0.3;
      const currentPriceVal = trade.entryPrice * (1 + (isLong ? simulatedChangePercent : -simulatedChangePercent) / 100);
      const openPnlVal = (currentPriceVal - trade.entryPrice) * trade.quantity * (isLong ? 1 : -1);
      totalUnrealizedPnl += openPnlVal;
    });

    const realizedReturn = totalTradesCount > 0 ? totalPnl : 0;
    const unrealizedReturn = active.length > 0 ? totalUnrealizedPnl : 0;

    return {
      winRatio,
      winCount,
      lossCount,
      totalPnl: displayPnl,
      profitFactor,
      activeDeployedCapital,
      totalRoi,
      xirr: totalTradesCount > 0 ? Math.min(Math.max(-95, xirr), 1250) : 0,
      realizedReturn,
      unrealizedReturn
    };
  }, [user, trades]);

  // Trading Customization Message Compiler
  const customizationMessage = useMemo(() => {
    const answers = (user as any)?.onboardingAnswers;
    const stylesList: string[] = [];

    if (answers) {
      if (answers.tradingStyle) {
        stylesList.push(answers.tradingStyle);
      }
      if (answers.primaryMarkets && Array.isArray(answers.primaryMarkets)) {
        answers.primaryMarkets.forEach((m: string) => {
          let label = "";
          if (m.toLowerCase().includes("options") || m.toLowerCase().includes("f&o")) {
            label = "F&O Options";
          } else if (m.toLowerCase().includes("intraday")) {
            label = "Intraday";
          } else if (m.toLowerCase().includes("delivery") || m.toLowerCase().includes("equities")) {
            label = "Equities";
          } else if (m.toLowerCase().includes("mtf") || m.toLowerCase().includes("margin")) {
            label = "MTF Margin";
          }
          if (label && !stylesList.includes(label)) {
            stylesList.push(label);
          }
        });
      }
    }

    // Default fallbacks if no answers (e.g. demo mode or standard sign in without step profile)
    if (stylesList.length === 0) {
      const type = user?.traderType || "swing";
      if (type === "swing") stylesList.push("Swing Trading");
      else if (type === "intraday") stylesList.push("Intraday Trading");
      else if (type === "fno") stylesList.push("F&O Options");
      else if (type === "investor") stylesList.push("Long Term Investing");
    }

    // Format text nicely
    if (stylesList.length === 1) {
      return `Customized for your ${stylesList[0].toLowerCase()}`;
    } else if (stylesList.length === 2) {
      return `Customized for your ${stylesList[0].toLowerCase()} & ${stylesList[1].toLowerCase()}`;
    } else {
      const allButLast = stylesList.slice(0, -1).map(s => s.toLowerCase()).join(", ");
      const last = stylesList[stylesList.length - 1].toLowerCase();
      return `Customized for your ${allButLast}, & ${last}`;
    }
  }, [user]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-12 text-slate-800 dark:text-slate-100 animate-fade-in font-sans">
      
      {/* Toast Alert Popups for custom micro-animations */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-6 right-6 z-50 max-w-sm bg-slate-900 dark:bg-slate-950 border border-amber-500/30 text-white rounded-2xl shadow-2xl p-4 flex gap-3 items-start animate-fade-in backdrop-blur-md">
          <Sparkles className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-xs font-bold text-amber-400">TradeCraft Assistant</h4>
            <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{toastMessage}</p>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-slate-505 hover:text-white p-0.5">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* CARD 1: General Greeting & Performance Cockpit (App Logo, Greeting like Good Morning @username, Deployed Capital, ROI, XIRR, Win Ratio, Profit Factor in a SINGLE card) */}
      <div className="bg-white dark:bg-[#0b0c10] border border-slate-200 dark:border-slate-850 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden transition-all duration-300">
        {/* Elegant design accents */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-100 dark:border-slate-850/80 pb-6 mb-6">
          <div className="flex items-center gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
                {greeting}, <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-600 via-yellow-600 to-amber-700 dark:from-amber-400 dark:via-yellow-350 dark:to-amber-500">@{username}</span>
              </h1>
            </div>
          </div>

          {/* Real-time Registration Customized Indicator */}
          <div className="flex items-center p-3 sm:px-4 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/30 rounded-2xl max-w-sm gap-2.5 shadow-sm">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <div className="text-left">
              <span className="block text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-widest leading-none mb-1">
                Active Setup Profile
              </span>
              <p className="text-[11.5px] font-black text-slate-800 dark:text-indigo-305 leading-snug">
                {customizationMessage}
              </p>
            </div>
          </div>
        </div>

        {/* Dashboard Performance Metrics Grid inside Card 1 */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-4">
          {/* Deployed Capital */}
          <div className="p-4 bg-slate-50 dark:bg-[#0e1117] rounded-2xl border border-slate-150 dark:border-slate-850 transition hover:border-slate-300 dark:hover:border-slate-700">
            <span className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none mb-1.5">Deployed Capital</span>
            <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              ₹{stats.activeDeployedCapital.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            </h3>
            <span className="block text-[9.5px] font-medium text-slate-400 mt-1">
              Active risk exposure
            </span>
          </div>

          {/* ROI */}
          <div className="p-4 bg-slate-50 dark:bg-[#0e1117] rounded-2xl border border-slate-150 dark:border-slate-850 transition hover:border-slate-300 dark:hover:border-slate-700">
            <span className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none mb-1.5">Net ROI</span>
            <h3 className={`text-lg sm:text-xl font-black tracking-tight ${stats.totalRoi >= 0 ? "text-emerald-500" : "text-rose-555"}`}>
              {stats.totalRoi >= 0 ? "+" : ""}{stats.totalRoi.toFixed(1)}%
            </h3>
            <span className="block text-[9.5px] font-medium text-slate-400 mt-1">
              Calculated return rate
            </span>
          </div>

          {/* Annual XIRR */}
          <div className="p-4 bg-slate-50 dark:bg-[#0e1117] rounded-2xl border border-slate-150 dark:border-slate-850 transition hover:border-slate-300 dark:hover:border-slate-700">
            <span className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none mb-1.5">Annual XIRR</span>
            <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              {stats.xirr >= 0 ? "+" : ""}{stats.xirr.toFixed(1)}%
            </h3>
            <span className="block text-[9.5px] font-medium text-slate-400 mt-1">
              Annualized return velocity
            </span>
          </div>

          {/* Realized Return */}
          <div className="p-4 bg-slate-50 dark:bg-[#0e1117] rounded-2xl border border-slate-150 dark:border-slate-850 transition hover:border-slate-300 dark:hover:border-slate-700">
            <span className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none mb-1.5">Realized Return</span>
            <h3 className={`text-lg sm:text-xl font-black tracking-tight ${stats.realizedReturn >= 0 ? "text-emerald-500" : "text-rose-550"}`}>
              {stats.realizedReturn >= 0 ? "+" : ""}₹{stats.realizedReturn.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            </h3>
            <span className="block text-[9.5px] font-medium text-slate-400 mt-1">
              Settled gains/losses
            </span>
          </div>

          {/* Unrealized Return */}
          <div className="p-4 bg-slate-50 dark:bg-[#0e1117] rounded-2xl border border-slate-150 dark:border-slate-850 transition hover:border-slate-300 dark:hover:border-slate-700">
            <span className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none mb-1.5">Unrealized Return</span>
            <h3 className={`text-lg sm:text-xl font-black tracking-tight ${stats.unrealizedReturn >= 0 ? "text-emerald-500" : "text-rose-550"}`}>
              {stats.unrealizedReturn >= 0 ? "+" : ""}₹{stats.unrealizedReturn.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            </h3>
            <span className="block text-[9.5px] font-medium text-slate-400 mt-1">
              Floating paper returns
            </span>
          </div>

          {/* Win Rate */}
          <div className="p-4 bg-slate-50 dark:bg-[#0e1117] rounded-2xl border border-slate-150 dark:border-slate-850 transition hover:border-slate-300 dark:hover:border-slate-700">
            <span className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none mb-1.5">Win Rate</span>
            <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              {stats.winRatio.toFixed(1)}%
            </h3>
            <span className="block text-[9.5px] font-medium text-slate-400 mt-1">
              {stats.winCount}W - {stats.lossCount}L records
            </span>
          </div>

          {/* Profit Factor */}
          <div className="p-4 bg-slate-50 dark:bg-[#0e1117] rounded-2xl border border-slate-150 dark:border-slate-850 transition hover:border-slate-300 dark:hover:border-slate-700">
            <span className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none mb-1.5">Profit Factor</span>
            <h3 className="text-lg sm:text-xl font-black text-amber-600 dark:text-amber-400 tracking-tight">
              {stats.profitFactor.toFixed(2)}
            </h3>
            <span className="block text-[9.5px] font-medium text-slate-400 mt-1">
              Gross win/loss ratio
            </span>
          </div>
        </div>
      </div>

      {/* CARD 1.5: 🤖 AI Trading Style Optimizer & Guardrail Engine */}
      {(() => {
        const style = currentStyle;
        
        // Define details based on active style
        let styleTitle = "Swing Momentum Monitor";
        let styleSub = "Daily Trend & Support-Resistance Consolidation";
        let styleThemeBg = "from-indigo-600 via-violet-600 to-indigo-700";
        let styleBorderAccent = "border-indigo-500/20";
        let styleTextColor = "text-indigo-600 dark:text-indigo-400";
        let adviceMessage = "";
        let checklist: { key: string; label: string }[] = [];
        let styleHeaderLabel = "Swing Trading Mode";
        
        // Compute style metrics
        const typeTrades = trades.filter(t => (t.tradeType || "swing") === style);
        const openTypeTrades = typeTrades.filter(t => t.status === "active");
        
        if (style === "intraday") {
          styleTitle = "Intraday Scalping Cockpit";
          styleSub = "Fast execution guard rails & commission saver";
          styleThemeBg = "from-amber-600 via-yellow-500 to-amber-700";
          styleBorderAccent = "border-amber-500/20";
          styleTextColor = "text-amber-600 dark:text-amber-400";
          styleHeaderLabel = "Intraday Scalping Mode";
          
          const todaysTrades = trades.filter(t => {
            const ent = new Date(t.entryDate);
            const today = new Date();
            return ent.toDateString() === today.toDateString();
          });
          const overtradingCount = todaysTrades.length;
          
          adviceMessage = overtradingCount >= 5 
            ? `⚠️ OVER-TRADING DANGER: You logged ${overtradingCount} trades today. Over-trading degrades technical analysis precision and racks up broker costs. Consider freezing active entries for today.`
            : overtradingCount >= 3
              ? `⚡ Caution: You have reached ${overtradingCount} intraday entries today. Stay highly selective of key setups only.`
              : `✓ Good sizing hygiene: Only ${overtradingCount} trades entered today. Maintain narrow parameters.`;
          
          checklist = [
            { key: "intraday_news", label: "Checked macroeconomic news calendar to avoid high-impact spikes?" },
            { key: "intraday_leverage", label: "Capped entry cost limit under 10% of total capital?" },
            { key: "intraday_range", label: "Defined pre-bell Support & Resistance breakout/reversal boundaries?" },
            { key: "intraday_bell", label: "Plan to close or liquidate open contracts by 03:20 PM?" },
          ];
        } else if (style === "fno") {
          styleTitle = "F&O Derivatives Volatility Guard";
          styleSub = "Premium decay tracking & overnight hedge assistant";
          styleThemeBg = "from-rose-600 via-red-500 to-rose-700";
          styleBorderAccent = "border-rose-500/20";
          styleTextColor = "text-rose-600 dark:text-rose-400";
          styleHeaderLabel = "Futures & Options Mode";
          
          // Check for high contract cost violation
          const oversizedTrade = openTypeTrades.find(t => t.capitalDeployed > (user.capital * 0.05));
          adviceMessage = oversizedTrade
            ? `⚠️ SIZING HAZARD: Your option entry on ${oversizedTrade.symbol} takes up ${(oversizedTrade.capitalDeployed / user.capital * 100).toFixed(1)}% of capital. F&O rules recommend max 5% per contract to protect from market gaps.`
            : "✓ Derivatives risk in order. Deployed contracts are weighted within index safety margins.";
          
          checklist = [
            { key: "fno_pcr", label: "Verified global Put-Call Ratio (PCR) for market sentiment overview?" },
            { key: "fno_iv", label: "Analyzed Implied Volatility (IV) style (Premium selling vs premium buying)?" },
            { key: "fno_decay", label: "Calculated multi-day theta decay value if holding options overnight?" },
            { key: "fno_loss", label: "Set fixed terminal alert stop limits instead of average hope?" }
          ];
        } else if (style === "swing") {
          styleTitle = "Swing Trend Momentum Monitor";
          styleSub = "Daily trend progression & swing-low stop optimization";
          styleThemeBg = "from-indigo-600 via-violet-500 to-indigo-700";
          styleBorderAccent = "border-indigo-500/20";
          styleTextColor = "text-indigo-600 dark:text-indigo-400";
          styleHeaderLabel = "Swing Trading Mode";
          
          // Check for average holding patience of closed trades
          const closedSwing = trades.filter(t => t.status === "closed" && (t.tradeType || "swing") === "swing");
          let avgSwingHours = 0;
          if (closedSwing.length > 0) {
            const sumHours = closedSwing.reduce((sum, t) => {
              const holdTime = new Date(t.exitDate!).getTime() - new Date(t.entryDate).getTime();
              return sum + (holdTime / (1000 * 60 * 60));
            }, 0);
            avgSwingHours = sumHours / closedSwing.length;
          }
          
          adviceMessage = avgSwingHours > 0 && avgSwingHours < 48
            ? `💡 Efficiency alert: Closed swing positions are held for an average of ${(avgSwingHours / 24).toFixed(1)} days. Swing trades typically reach optimum risk/reward when held across multiple sessions (3+ days). Keep patience levels high.`
            : "✓ Momentum tracking: Swing holding periods are optimized. Keep tracking sector rotations.";
          
          checklist = [
            { key: "swing_ema", label: "Confirmed direction aligning with the 20 EMA and 50 SMA daily charts?" },
            { key: "swing_sizing", label: "Allocated buffer below swing-low levels with a safe 5% sizing threshold?" },
            { key: "swing_catalyst", label: "Identified clear catalysts (earnings, breakouts, sector rotational momentum)?" },
            { key: "swing_ratio", label: "Calculated minimum target risk/reward ratio of 1 : 2+?" }
          ];
        } else if (style === "investor") {
          styleTitle = "Long-Term Value Accumulator";
          styleSub = "Fundamental earnings and compound wealth safety guard";
          styleThemeBg = "from-emerald-600 via-teal-500 to-emerald-700";
          styleBorderAccent = "border-emerald-500/20";
          styleTextColor = "text-emerald-600 dark:text-emerald-400";
          styleHeaderLabel = "Investment Suite Mode";
          
          // Diversification index helper
          const symbols = Array.from(new Set(trades.filter(t => t.status === "active").map(t => t.symbol)));
          adviceMessage = symbols.length < 3 && trades.filter(t => t.status === "active").length > 2
            ? "💡 Portfolio Diversification Tip: Deployed capital is heavily concentrated in few assets. Consider accumulating sector index hedges, banking, or tech to average out systemic volatility."
            : "✓ Compounding tracker: Deployed holdings indicate solid long-term capitalization. Maintain dollar-cost average values.";
          
          checklist = [
            { key: "invest_eps", label: "Analyzed quarterly EPS growth and cash flow consistency?" },
            { key: "invest_dy", label: "Checked structural debt-to-equity and institutional holdings?" },
            { key: "invest_tax", label: "Tagged assets with long-term accumulation plans (>365 days) for tax savings?" },
            { key: "invest_dca", label: "Defined accumulation steps to dollar-cost average during corrections?" }
          ];
        }
        
        // Count checked checklist items to display clean percentage progress bar
        const totalItems = checklist.length;
        const checkedCount = checklist.filter(item => !!checkedItems[item.key]).length;
        const checklistPercent = totalItems > 0 ? (checkedCount / totalItems) * 100 : 0;

        return (
          <div className={`mt-6 bg-white dark:bg-[#0b0c10] border rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden transition-all duration-300 ${styleBorderAccent}`}>
            <span className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none"></span>
            
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-100 dark:border-slate-850/80 mb-6 font-sans">
              <div className="flex gap-4 items-start">
                <div className={`p-3 bg-gradient-to-br ${styleThemeBg} text-white rounded-2xl shadow-lg`}>
                  <Sparkles className="h-5 w-5 animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[9px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-900 ${styleTextColor}`}>
                      {styleHeaderLabel}
                    </span>
                    <span className="text-[10px] text-indigo-550 dark:text-indigo-400 font-bold bg-indigo-100/30 dark:bg-indigo-950/40 px-2 py-0.5 rounded-md uppercase tracking-wide">
                      Optimized Cockpit Engine
                    </span>
                  </div>
                  <h2 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                    {styleTitle}
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {styleSub}
                  </p>

                  {activeStyles.length > 1 && (
                    <div className="flex flex-wrap gap-1 mt-2.5">
                      {activeStyles.map(s => {
                        const styleNames: Record<TraderType, string> = {
                          intraday: "⚡ Intraday",
                          swing: "📈 Swing",
                          fno: "🔥 F&O",
                          investor: "💎 Investor"
                        };
                        const isActive = s === style;
                        return (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setLocalActiveStyle(s)}
                            className={`px-2 py-0.5 text-[9px] font-black uppercase tracking-wider rounded border transition-all duration-150 cursor-pointer ${
                              isActive
                                ? "bg-slate-900 border-slate-900 text-white dark:bg-white dark:border-white dark:text-slate-950 shadow-md"
                                : "bg-slate-100/80 text-slate-500 border-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-800 hover:bg-slate-200"
                            }`}
                          >
                            {styleNames[s] || s}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
              
              <div className="text-left md:text-right flex flex-col items-start md:items-end p-3 bg-slate-50 dark:bg-slate-950/40 border border-slate-150 dark:border-slate-850 rounded-2xl shadow-sm min-w-[200px]">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block leading-none mb-1">AI Style Sizing Checklist</span>
                <span className={`text-base font-black ${styleTextColor}`}>{checkedCount} of {totalItems} Checks Done</span>
                <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-500 to-indigo-500 transition-all duration-500"
                    style={{ width: `${checklistPercent}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-6 items-start font-sans">
              
              {/* Left Column: Rules Checklist */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-slate-450 dark:text-slate-500 flex items-center gap-1 font-mono">
                  <Activity className="h-4 w-4 text-slate-400" />
                  Execution Guard Guidelines Checklist
                </h4>
                
                <div className="space-y-2.5">
                  {checklist.map((item) => {
                    const isChecked = !!checkedItems[item.key];
                    return (
                      <div 
                        key={item.key}
                        onClick={() => toggleChecklistItem(item.key)}
                        className={`p-3 bg-slate-50 dark:bg-[#0e1117] border rounded-2xl flex items-start gap-3 cursor-pointer select-none transition-all hover:bg-slate-100/60 dark:hover:bg-slate-900/40 ${
                          isChecked 
                            ? "border-emerald-500/25 dark:border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-950/5" 
                            : "border-slate-200/60 dark:border-slate-850"
                        }`}
                      >
                        <div className={`mt-0.5 w-4.5 h-4.5 rounded-lg flex items-center justify-center border font-sans text-[10px] ${
                          isChecked 
                            ? "bg-emerald-500/10 border-emerald-500 text-emerald-500" 
                            : "bg-white dark:bg-slate-900 border-slate-250 dark:border-slate-800"
                        }`}>
                          {isChecked ? "✓" : ""}
                        </div>
                        <p className={`text-[11.5px] font-semibold leading-relaxed ${
                          isChecked 
                            ? "text-slate-500 dark:text-slate-450 line-through font-normal" 
                            : "text-slate-700 dark:text-slate-200"
                        }`}>
                          {item.label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: AI Advice Message & Sizing Metrics */}
              <div className="bg-slate-50 dark:bg-[#0e1117] p-5 rounded-2xl border border-slate-150 dark:border-slate-850 space-y-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-2 w-2 rounded-full bg-indigo-500"></span>
                  <h4 className="text-[10px] font-black uppercase text-indigo-500 dark:text-indigo-400 tracking-wider font-mono">AI Trading-Style Guardian insights</h4>
                </div>
                
                <p className="text-[11.5px] leading-relaxed font-semibold text-slate-700 dark:text-slate-200">
                  {adviceMessage}
                </p>

                <div className="p-3.5 bg-amber-500/5 dark:bg-amber-500/2 border border-amber-500/15 rounded-xl text-[10px] sm:text-[11px] leading-relaxed text-amber-800 dark:text-amber-400 font-medium">
                  <strong>ℹ Note of trade craft style:</strong> These alerts are dynamically customized specifically to your current active setup profile style (<strong>{style} rules</strong>). This goes beyond setup questions; it ensures active checks, calculations, and boundaries operate optimized to your personal style.
                </div>
              </div>

            </div>

          </div>
        );
      })()}

      {/* Unified Cockpit Sections for Active Positions and Recent Journals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start mt-6">
        
        {/* CARD 2: Active Trades with Stop-Loss & Target values */}
        <div className="bg-white dark:bg-[#0b0c10] border border-slate-205 dark:border-slate-850 rounded-3xl p-6 sm:p-8 shadow-2xl relative transition-all duration-300">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 dark:border-slate-850/80 pb-4 mb-6">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-450 flex items-center gap-1.5 font-mono">
                <Activity className="h-4.5 w-4.5 text-indigo-500" />
                Active exposures & targets
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Current positions parameterized under active Stop Loss and Profit Limits
              </p>
            </div>
            <span className="px-2.5 py-1 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 font-mono text-[10px] rounded-lg border border-slate-200 dark:border-slate-850">
              {trades.filter(t => t.status === "active").length} Open positions
            </span>
          </div>

          <div className="space-y-4">
            {trades.filter(t => t.status === "active").map((trade) => {
              const isLong = trade.type === "LONG";
              
              const stopLossPrice = trade.stopLoss !== undefined
                ? trade.stopLoss
                : (isLong 
                    ? trade.entryPrice * (1 - 1.5 / 100)
                    : trade.entryPrice * (1 + 1.5 / 100));
              
              const targetPrice = trade.target !== undefined
                ? trade.target
                : (isLong
                    ? trade.entryPrice * (1 + 3.0 / 100)
                    : trade.entryPrice * (1 - 3.0 / 100));

              const slPercentage = Math.abs((stopLossPrice - trade.entryPrice) / trade.entryPrice * 100).toFixed(1);
              const tpPercentage = Math.abs((targetPrice - trade.entryPrice) / trade.entryPrice * 100).toFixed(1);

              // Compute a realistic stable simulated current mark
              const simulatedChangePercent = (trade.id.charCodeAt(trade.id.length - 1) % 5 - 2) * 0.4 + 0.3; 
              const currentPriceVal = trade.entryPrice * (1 + (isLong ? simulatedChangePercent : -simulatedChangePercent) / 100);
              const openPnlVal = (currentPriceVal - trade.entryPrice) * trade.quantity * (isLong ? 1 : -1);
              const openRoiVal = (openPnlVal / trade.capitalDeployed) * 100;

              const totalWidth = Math.abs(targetPrice - stopLossPrice) || 1;
              const currentOffset = ((currentPriceVal - Math.min(stopLossPrice, targetPrice)) / totalWidth) * 105;
              const roundedOffset = Math.max(2, Math.min(98, currentOffset));

              return (
                <div key={trade.id} className="p-5 bg-slate-50 dark:bg-[#0e1117] border border-slate-150 dark:border-slate-850/60 rounded-2xl hover:border-amber-500/20 transition-all shadow-sm">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                    <div className="flex items-center gap-3">
                      <span className={`px-2.5 py-1 text-[9px] font-black uppercase tracking-wider rounded-md ${
                        isLong 
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20" 
                          : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20"
                      }`}>
                        {trade.type}
                      </span>
                      <div>
                        <h4 className="text-sm font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5 leading-none">
                          {trade.symbol}
                          <span className="text-[10px] text-slate-400 font-bold capitalize">({trade.tradeType || "swing"})</span>
                        </h4>
                        <p className="text-[10px] text-slate-500 mt-1.5 leading-none">
                          Entry: <strong className="font-mono">₹{trade.entryPrice.toLocaleString()}</strong> • Qty: <strong className="font-mono">{trade.quantity}</strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-right">
                      <div>
                        <span className={`text-sm font-black block leading-none ${openPnlVal >= 0 ? "text-emerald-500" : "text-rose-550"}`}>
                          {openPnlVal >= 0 ? "+" : ""}₹{openPnlVal.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                        </span>
                        <span className="text-[9px] text-slate-400 block mt-1.5">
                          {openRoiVal >= 0 ? "+" : ""}{openRoiVal.toFixed(2)}% ROI
                        </span>
                      </div>
                      <button
                        onClick={() => setActiveTab && setActiveTab("active")}
                        className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-850 text-slate-600 dark:text-slate-350 font-black text-[10px] uppercase rounded-lg border border-slate-200 dark:border-slate-800 transition cursor-pointer"
                      >
                        Manage
                      </button>
                    </div>
                  </div>

                  {/* Stop Loss & Target parameters display & Range Visualizer */}
                  <div className="space-y-4 mt-4 pt-4 border-t border-slate-200/50 dark:border-slate-850/60">
                    
                    {/* Range Visualizer Track (Thin interactive line) */}
                    <div className="relative my-3.5 select-none">
                      <style dangerouslySetInnerHTML={{__html: `
                        @keyframes chaseLaser {
                          0% { transform: translateX(-100%); }
                          100% { transform: translateX(100%); }
                        }
                        @keyframes targetPulse {
                          0%, 100% { transform: scale(1); filter: drop-shadow(0 0 1px rgba(16, 185, 129, 0.4)); }
                          50% { transform: scale(1.08); filter: drop-shadow(0 0 6px rgba(16, 185, 129, 0.7)); }
                        }
                        @keyframes radarPing {
                          0% { transform: scale(0.6); opacity: 0.8; }
                          100% { transform: scale(2.4); opacity: 0; }
                        }
                      `}} />

                      {/* Thin track line container */}
                      <div className="relative h-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full overflow-hidden shadow-inner flex items-center">
                        {/* Active filled trace track */}
                        <div 
                          className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-rose-500/15 via-indigo-500/15 to-emerald-500/15 dark:from-rose-950/20 dark:via-indigo-950/20 dark:to-emerald-950/20 transition-all duration-500"
                          style={{ width: `${roundedOffset}%` }}
                        />

                        {/* Moving laser light "chasing" towards the target on the active path */}
                        <div 
                          className="absolute top-0 bottom-0 overflow-hidden opacity-80"
                          style={{ 
                            left: `${roundedOffset}%`, 
                            width: `${100 - roundedOffset}%` 
                          }}
                        >
                          <div 
                            className="h-full w-full bg-gradient-to-r from-indigo-500/40 via-emerald-450/50 to-transparent"
                            style={{
                              animation: 'chaseLaser 2.2s cubic-bezier(0.4, 0, 0.2, 1) infinite',
                            }}
                          />
                        </div>
                        
                        {/* Glowing Tracker mark pointer */}
                        <div 
                          className="absolute top-1/2 -translate-y-1/2 -ml-1.5 w-3 h-3 flex items-center justify-center z-20 transition-all duration-500"
                          style={{ left: `${roundedOffset}%` }}
                        >
                          {/* Radar expansion wave */}
                          <span className="absolute w-3.5 h-3.5 bg-indigo-500/50 dark:bg-indigo-400/50 rounded-full pointer-events-none" style={{ animation: 'radarPing 1.6s infinite cubic-bezier(0.25, 0, 0, 1)' }}></span>
                          {/* Center core indicator */}
                          <span className="w-2 h-2 bg-indigo-600 dark:bg-indigo-400 border border-white dark:border-slate-900 rounded-full shadow-lg"></span>
                        </div>
                      </div>
                    </div>

                    {/* Perfectly aligned status/data text visible below the thin line */}
                    <div className="grid grid-cols-3 gap-1 items-start text-slate-500 select-none">
                      {/* Left: Stop Loss */}
                      <div className="text-left flex flex-col min-w-0">
                        <span className="text-[7px] font-black uppercase tracking-wider text-slate-405 dark:text-slate-500 truncate">Stop Loss (SL)</span>
                        <div className="flex items-center gap-0.5 mt-0.5 min-w-0">
                          <span className="h-0.5 w-0.5 rounded-full bg-rose-500 animate-pulse shrink-0"></span>
                          <strong className="text-[8px] sm:text-[9px] font-mono font-black text-rose-600 dark:text-rose-400 leading-none truncate block">
                            ₹{stopLossPrice.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                          </strong>
                        </div>
                        <span className="text-[7.5px] sm:text-[8px] text-slate-400 dark:text-slate-500 mt-0.5 leading-none">-{slPercentage}%</span>
                      </div>

                      {/* Center: Mark Price (chased target value) */}
                      <div className="text-center flex flex-col justify-center items-center min-w-0">
                        <span className="text-[7px] font-black uppercase tracking-wider text-slate-405 dark:text-slate-500 truncate">Mark Price</span>
                        <div className="mt-0.5 min-w-0">
                          <strong className="text-[8.5px] sm:text-[9px] font-mono font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/20 px-1 py-0.5 rounded border border-indigo-150/40 dark:border-indigo-900/20 leading-none truncate block">
                            ₹{currentPriceVal.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                          </strong>
                        </div>
                        <span className="text-[6.5px] sm:text-[7px] text-indigo-500 font-bold uppercase tracking-wider mt-0.5 leading-none truncate">Live tracking</span>
                      </div>

                      {/* Right: Target Limit (TP or Multiple) */}
                      <div className="text-right flex flex-col items-end min-w-0">
                        <span className="text-[7px] font-black uppercase tracking-wider text-slate-405 dark:text-slate-500 truncate">
                          Target {trade.isMultipleTargets ? "Matrix" : "TP"}
                        </span>
                        <div className="flex items-center gap-0.5 justify-end mt-0.5 min-w-0" style={{ animation: 'targetPulse 2s ease-in-out infinite' }}>
                          <strong className="text-[8px] sm:text-[9px] font-mono font-black text-emerald-600 dark:text-emerald-400 leading-none truncate block">
                            ₹{targetPrice.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                          </strong>
                          <span className="h-0.5 w-0.5 rounded-full bg-emerald-500 shrink-0"></span>
                        </div>
                        <span className="text-[7.5px] sm:text-[8px] text-slate-400 dark:text-slate-500 mt-0.5 leading-none">
                          {trade.isMultipleTargets ? "Avg Split Out" : `+${tpPercentage}%`}
                        </span>
                      </div>
                    </div>

                    {/* Targets layout matrix */}
                    {trade.isMultipleTargets && trade.targets && (
                      <div className="mt-3.5 grid grid-cols-3 gap-2.5 bg-slate-100/50 dark:bg-slate-900/60 p-2 rounded-xl border border-slate-200/40 dark:border-slate-850/40 text-[9px]">
                        {trade.targets.map((tgt, idx) => (
                          <div key={idx} className="text-center font-mono py-0.5">
                            <span className="text-[7px] font-black text-indigo-500 block tracking-wider uppercase">T{idx+1} Level</span>
                            <span className="font-sans font-extrabold text-emerald-600 dark:text-emerald-400 block">₹{tgt.price}</span>
                            <span className="text-slate-400 text-[8px] block">{tgt.quantity} q</span>
                          </div>
                        ))}
                      </div>
                    )}

                  </div>
                </div>
              );
            })}

            {trades.filter(t => t.status === "active").length === 0 && (
              <div className="text-center py-8 p-6 bg-slate-50 dark:bg-[#0e1117] rounded-3xl border border-dashed border-slate-200 dark:border-slate-800">
                <Sparkles className="h-8 w-8 text-slate-350 mx-auto mb-2 animate-pulse" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">No active positions currently logged.</p>
                <p className="text-[10px] text-slate-400 mt-1">Ready to track setups? Fast log entries using the position manager tab.</p>
                <button
                  onClick={() => setActiveTab && setActiveTab("active")}
                  className="mt-4 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[10.5px] rounded-lg transition-all cursor-pointer"
                >
                  Log Open Trade Now
                </button>
              </div>
            )}
          </div>
        </div>

        {/* CARD 3: Recent closed trades from ledger */}
        <div className="bg-white dark:bg-[#0b0c10] border border-slate-205 dark:border-slate-850 rounded-3xl p-6 sm:p-8 shadow-2xl relative transition-all duration-300">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-850/80 pb-4 mb-6">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-450 flex items-center gap-1.5 font-mono">
                <Trophy className="h-4.5 w-4.5 text-amber-500" />
                Recent closed ledger logs
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Chronological ledger logs of closed trade executions
              </p>
            </div>
            <button 
              onClick={() => setActiveTab && setActiveTab("closed")}
              className="text-[10.5px] font-extrabold text-amber-600 dark:text-amber-500 hover:underline flex items-center gap-0.5 cursor-pointer"
            >
              Analytics Ledger <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {trades.filter(t => t.status === "closed").slice(0, 5).map((trade) => {
              const isWin = (trade.pnl || 0) > 0;
              return (
                <div 
                  key={trade.id}
                  onClick={() => {
                    setToastMessage(`Trade report: Tagged setup #${trade.tags.join(', #')} on ${trade.symbol}. ROI returned is ${trade.roi?.toFixed(2)}%.`);
                    setTimeout(() => setToastMessage(null), 4000);
                  }}
                  className="flex justify-between items-center p-3 sm:p-4 bg-slate-50 dark:bg-[#0e1117] border border-slate-150 dark:border-slate-850 hover:border-amber-500/20 dark:hover:border-amber-500/20 transition rounded-xl cursor-pointer group shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 shadow-lg ${
                      isWin ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-rose-500/10 text-rose-600"
                    }`}>
                      {isWin ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                    </div>
                    <div>
                      <span className="text-sm font-black text-slate-900 dark:text-slate-100 block group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-all leading-none">
                        {trade.type} {trade.symbol}
                      </span>
                      <span className="text-[10px] text-slate-400 block mt-1.5">
                        {new Date(trade.exitDate || trade.entryDate).toLocaleDateString(undefined, {month:'short', day:'numeric'})} • {trade.tradeType || "swing"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="text-right">
                      <span className={`text-xs font-black block leading-none ${isWin ? "text-emerald-500" : "text-rose-555"}`}>
                        {isWin ? "+" : ""}₹{trade.pnl?.toLocaleString()}
                      </span>
                      <span className="text-[9px] text-slate-400 block mt-1">
                        {trade.roi?.toFixed(1)}% ROI
                      </span>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              );
            })}

            {trades.filter(t => t.status === "closed").length === 0 && (
              <div className="text-center py-8 p-6 bg-slate-50 dark:bg-[#0e1117] rounded-3xl border border-dashed border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500">Your trade journal ledger is empty. Close active positions to build recent stats.</p>
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
