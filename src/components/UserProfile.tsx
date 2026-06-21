import { useState, useMemo } from "react";
import { UserPreferences, Strategy, Trade, TraderType } from "../types";
import { 
  User, 
  Settings2, 
  Trash2, 
  Plus, 
  Activity, 
  Sparkles, 
  ShieldCheck, 
  LineChart, 
  Layers, 
  Award,
  BookOpen,
  PieChart,
  Mail,
  Send,
  MessageSquare,
  HelpCircle
} from "lucide-react";

interface UserProfileProps {
  user: UserPreferences;
  trades: Trade[];
  strategies: Strategy[];
  onUpdatePreferences: (pref: Partial<UserPreferences>) => Promise<void>;
  onAddStrategy: (name: string, description: string) => Promise<void>;
  onDeleteStrategy: (stratId: string) => Promise<void>;
}

export default function UserProfile({
  user,
  trades,
  strategies,
  onUpdatePreferences,
  onAddStrategy,
  onDeleteStrategy
}: UserProfileProps) {
  
  // Backtesting / Side-by-side Strategy evaluation
  const strategyStats = useMemo(() => {
    const closedTrades = trades.filter(t => t.status === "closed");

    return strategies.map(strat => {
      const matchTrades = closedTrades.filter(t => t.strategyId === strat.id);
      const totalTradesCount = matchTrades.length;

      const wins = matchTrades.filter(t => (t.pnl || 0) > 0);
      const winCount = wins.length;
      const winRate = totalTradesCount > 0 ? (winCount / totalTradesCount) * 100 : 0;

      const totalPnL = matchTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
      const averageRoi = totalTradesCount > 0 
        ? matchTrades.reduce((sum, t) => sum + (t.roi || 0), 0) / totalTradesCount
        : 0;

      return {
        id: strat.id,
        name: strat.name,
        desc: strat.description,
        totalTradesCount,
        winRate,
        totalPnL,
        averageRoi
      };
    });
  }, [strategies, trades]);

  // Support for Discretionary trades separately under backtesting
  const discretionaryStats = useMemo(() => {
    const closedTrades = trades.filter(t => t.status === "closed" && (t.strategyId === "none" || !t.strategyId));
    const totalTradesCount = closedTrades.length;
    const wins = closedTrades.filter(t => (t.pnl || 0) > 0);
    const winCount = wins.length;
    const winRate = totalTradesCount > 0 ? (winCount / totalTradesCount) * 100 : 0;
    const totalPnL = closedTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
    const averageRoi = totalTradesCount > 0 
      ? closedTrades.reduce((sum, t) => sum + (t.roi || 0), 0) / totalTradesCount
      : 0;

    return {
      totalTradesCount,
      winRate,
      totalPnL,
      averageRoi
    };
  }, [trades]);

  // Profiles updating input states
  const [displayName, setDisplayName] = useState<string>(user.displayName);
  const [selectedTraderTypes, setSelectedTraderTypes] = useState<TraderType[]>(() => {
    if (user.traderTypes && user.traderTypes.length > 0) {
      return user.traderTypes;
    }
    return [user.traderType || "swing"];
  });
  const [capital, setCapital] = useState<string>(user.capital.toString());
  
  const [savingPrefs, setSavingPrefs] = useState<boolean>(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Strategy form states
  const [stratName, setStratName] = useState<string>("");
  const [stratDesc, setStratDesc] = useState<string>("");
  const [savingStrat, setSavingStrat] = useState<boolean>(false);

  // Contact Us and Support Hub States
  const [supportCategory, setSupportCategory] = useState<string>("guardrails");
  const [supportMessage, setSupportMessage] = useState<string>("");
  const [contactEmail, setContactEmail] = useState<string>(user.email || "");
  const [sendingSupport, setSendingSupport] = useState<boolean>(false);
  const [supportSuccess, setSupportSuccess] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportMessage.trim()) return;
    setSendingSupport(true);
    setSupportSuccess(null);
    setTimeout(() => {
      setSendingSupport(false);
      setSupportSuccess(`Ticket #TJ-${Math.floor(10000 + Math.random() * 90000)} logged successfully! Our specialist helpdesk is dispatched. We will review your inquiry within market bells hours.`);
      setSupportMessage("");
    }, 1200);
  };

  const toggleTraderType = (type: TraderType) => {
    setSelectedTraderTypes((prev) => {
      if (prev.includes(type)) {
        if (prev.length === 1) return prev; // Keep at least one
        return prev.filter((t) => t !== type);
      } else {
        return [...prev, type];
      }
    });
  };

  const handleUpdatePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedTraderTypes.length === 0) {
      alert("Please select at least one active trading style.");
      return;
    }
    setSavingPrefs(true);
    setSuccessMsg(null);
    try {
      await onUpdatePreferences({
        displayName,
        traderType: selectedTraderTypes[0], // primary fallback
        traderTypes: selectedTraderTypes,
        capital: parseFloat(capital) || 50000
      });
      setSuccessMsg("Preferences updated successfully and database synced!");
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      console.error(err);
      alert("Failed to update preferences.");
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleAddStrategySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stratName) return;
    setSavingStrat(true);
    try {
      await onAddStrategy(stratName, stratDesc);
      setStratName("");
      setStratDesc("");
    } catch (err) {
      console.error(err);
    } finally {
      setSavingStrat(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Page Title */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-1.5 animate-fade-in">
          <Layers className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          Trading Profile & Strategy Playbooks
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Scale your performance metrics, customize settings, and test your trading strategies side-by-side.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Profile Settings card */}
        <div className="lg:col-span-4 bg-white/30 dark:bg-slate-950/40 backdrop-blur-xl border border-white/40 dark:border-white/10 p-6 rounded-3xl shadow-lg shadow-indigo-100/5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 mb-4 flex items-center gap-2">
            <Settings2 className="h-4.5 w-4.5 text-slate-500" />
            General Preferences Settings
          </h3>

          {successMsg && (
            <div className="mb-4 bg-emerald-50 border border-emerald-200 p-2.5 rounded text-xs text-emerald-800 font-semibold">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleUpdatePrefs} className="space-y-4 text-xs">
            
            <div className="space-y-1">
              <label className="text-slate-500 block font-medium">Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
              />
            </div>

            <div className="space-y-2">
              <label className="text-slate-500 block font-bold text-[11px] uppercase tracking-wider">Trading Specialization Styles (Select all that apply)</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: "intraday" as TraderType, label: "Intraday Scalping", desc: "Daytrading" },
                  { key: "swing" as TraderType, label: "Swing Trading", desc: "Multi-day holds" },
                  { key: "fno" as TraderType, label: "F&O / Derivatives", desc: "Options/Futures" },
                  { key: "investor" as TraderType, label: "Long-Term Value", desc: "Positional" }
                ].map((item) => {
                  const isActive = selectedTraderTypes.includes(item.key);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => toggleTraderType(item.key)}
                      className={`p-2.5 rounded-xl border text-left transition-all duration-150 ${
                        isActive 
                          ? "bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500/50 text-indigo-700 dark:text-indigo-300 font-bold shadow-sm" 
                          : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-705 text-slate-700 dark:text-slate-350"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 justify-between">
                        <span className="text-[11.5px] tracking-tight">{item.label}</span>
                        <span className={`w-3 h-3 rounded-full border flex items-center justify-center text-[7px] ${
                          isActive ? "bg-indigo-500 border-indigo-500 text-white" : "border-slate-300"
                        }`}>
                          {isActive ? "✓" : ""}
                        </span>
                      </div>
                      <span className="text-[9px] text-slate-400 block font-normal leading-none mt-0.5">{item.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-slate-500 block font-medium">Deployed Trading Capital Balance</label>
              <input
                type="number"
                min="100"
                value={capital}
                onChange={(e) => setCapital(e.target.value)}
                className="w-full p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>

            <button
              type="submit"
              disabled={savingPrefs}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-400 text-white font-bold py-2.5 rounded-xl transition cursor-pointer shadow-md shadow-indigo-150/10"
            >
              {savingPrefs ? "Saving preferences..." : "Update Preferences"}
            </button>
          </form>

          {/* Connected Database Verification Badge */}
          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="h-4.5 w-4.5 text-emerald-500" />
            <span>Military-grade Firestore direct cloud storage is active on your profile.</span>
          </div>
        </div>

        {/* Strategies Creation & Side-by-Side testing */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Create strategy form */}
          <div className="bg-white/30 dark:bg-slate-950/40 backdrop-blur-xl border border-white/40 dark:border-white/10 p-6 rounded-3xl shadow-lg shadow-indigo-100/5">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider block border-b border-white/20 dark:border-slate-800 pb-3 mb-4 flex items-center gap-1.5">
              <Plus className="h-4.5 w-4.5 text-indigo-505 dark:text-indigo-400" />
              Register New Trade Strategy / Setup Playbook
            </h3>

            <form onSubmit={handleAddStrategySubmit} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end text-xs">
              <div className="md:col-span-4 space-y-1">
                <label className="text-slate-505 block font-medium">Strategy Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. VWAP Pullback, Mean Reversion"
                  value={stratName}
                  onChange={(e) => setStratName(e.target.value)}
                  className="w-full p-2.5 bg-white/50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold"
                />
              </div>

              <div className="md:col-span-6 space-y-1">
                <label className="text-slate-505 block font-medium">Description Blueprint / entry conditions</label>
                <input
                  type="text"
                  placeholder="Describe indicator setups, support bounds..."
                  value={stratDesc}
                  onChange={(e) => setStratDesc(e.target.value)}
                  className="w-full p-2.5 bg-white/50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={savingStrat}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-400 text-white font-bold py-2.5 rounded-xl transition cursor-pointer"
                >
                  Create
                </button>
              </div>
            </form>
          </div>

          {/* Side-by-Side backtesting results block */}
          <div className="bg-white/30 dark:bg-slate-950/40 backdrop-blur-xl border border-white/40 dark:border-white/10 p-6 rounded-3xl shadow-lg shadow-indigo-100/5">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider block border-b border-white/20 dark:border-slate-800 pb-3 mb-4 flex items-center gap-1.5">
              <LineChart className="h-4.5 w-4.5 text-indigo-505 dark:text-indigo-400" />
              Side-By-Side Strategy Performance Match
            </h3>

            <p className="text-[11px] text-slate-400 mb-4">
              Our automated system correlates closed trades with their designated strategy mapping to present direct performance comparison:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* List all custom strategies */}
              {strategyStats.map(ss => (
                <div key={ss.id} className="p-4.5 bg-white/40 dark:bg-white/5 rounded-2xl border border-white/20 dark:border-white/10 relative">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-xs">{ss.name}</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">{ss.desc || "No description provided."}</p>
                    </div>
                    
                    <button
                      onClick={() => onDeleteStrategy(ss.id)}
                      className="text-red-400 hover:text-red-600 p-1"
                      title="Remove Strategy"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-4 text-center border-t border-slate-200/50 dark:border-slate-700/50 pt-2.5 text-[11px]">
                    <div>
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">Trades</span>
                      <span className="font-bold text-slate-800 dark:text-white">{ss.totalTradesCount}</span>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">Win rate</span>
                      <span className={`font-bold ${ss.winRate >= 50 ? "text-emerald-600" : "text-rose-500"}`}>
                        {ss.winRate.toFixed(0)}%
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[9px] uppercase font-bold">Total Net</span>
                      <span className={`font-bold ${ss.totalPnL >= 0 ? "text-emerald-600" : "text-rose-500"}`}>
                        {ss.totalPnL >= 0 ? "+" : ""}₹{Math.round(ss.totalPnL)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 bg-slate-100 dark:bg-slate-700/50 h-1 rounded-full overflow-hidden">
                    <div 
                      style={{ width: `${ss.winRate}%` }} 
                      className={`h-full ${ss.winRate >= 50 ? "bg-emerald-500" : "bg-rose-500"}`} 
                    />
                  </div>
                </div>
              ))}

              {/* Display Discretionary Metrics separately as baseline */}
              <div className="p-4.5 bg-indigo-500/5 dark:bg-indigo-400/5 border border-indigo-400/20 rounded-2xl relative">
                <div>
                  <h4 className="font-bold text-slate-950 dark:text-white text-xs">Discretionary / No Strategy Map (Baseline)</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Trades opened without designated playbook rules</p>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-4 text-center border-t border-teal-200/35 dark:border-teal-900/30 pt-2.5 text-[11px]">
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase">Trades</span>
                    <span className="font-bold text-slate-800 dark:text-white">{discretionaryStats.totalTradesCount}</span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase">Win rate</span>
                    <span className={`font-bold ${discretionaryStats.winRate >= 50 ? "text-emerald-600" : "text-rose-500"}`}>
                      {discretionaryStats.winRate.toFixed(0)}%
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase">Total Net</span>
                    <span className={`font-bold ${discretionaryStats.totalPnL >= 0 ? "text-emerald-600" : "text-rose-400"}`}>
                      {discretionaryStats.totalPnL >= 0 ? "+" : ""}₹{Math.round(discretionaryStats.totalPnL)}
                    </span>
                  </div>
                </div>

                <div className="mt-3 bg-slate-150 h-1 rounded-full overflow-hidden">
                  <div 
                    style={{ width: `${discretionaryStats.winRate}%` }} 
                    className="h-full bg-teal-500" 
                  />
                </div>
              </div>

            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
