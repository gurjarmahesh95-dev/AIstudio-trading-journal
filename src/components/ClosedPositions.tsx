import { useState, useMemo } from "react";
import { Trade, UserPreferences, Strategy, Emotion } from "../types";
import Markdown from "react-markdown";
import { 
  Download, 
  Calendar, 
  BrainCircuit, 
  Trash2, 
  LineChart, 
  TrendingUp, 
  TrendingDown, 
  BookOpen, 
  Clock, 
  ChevronLeft, 
  ChevronRight, 
  BadgeAlert,
  Loader2,
  Sparkles,
  RefreshCw,
  Search,
  Filter,
  CheckCircle,
  HelpCircle
} from "lucide-react";

interface ClosedPositionsProps {
  user: UserPreferences;
  trades: Trade[];
  strategies: Strategy[];
  onDeleteTrade: (tradeId: string) => Promise<void>;
}

export default function ClosedPositions({
  user,
  trades,
  strategies,
  onDeleteTrade
}: ClosedPositionsProps) {
  
  const closedTrades = useMemo(() => trades.filter(t => t.status === "closed"), [trades]);

  // Calendar selections
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [calendarViewMode, setCalendarViewMode] = useState<"weekly" | "monthly" | "yearly">("monthly");
  const [selectedMonthDate, setSelectedMonthDate] = useState<Date | null>(null);

  // Search/Filters
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedFilterStrategy, setSelectedFilterStrategy] = useState<string>("all");

  // AI states
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Calendar computation
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = useMemo(() => {
    const date = new Date(year, month, 1);
    const days: Date[] = [];
    while (date.getMonth() === month) {
      days.push(new Date(date));
      date.setDate(date.getDate() + 1);
    }
    return days;
  }, [year, month]);

  // Padding days for grid offset
  const firstDayIndex = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    return firstDay.getDay(); // 0 is Sunday, 1 is Monday ...
  }, [year, month]);

  // Weekly computation helpers
  const startOfWeek = useMemo(() => {
    const d = new Date(currentDate);
    const day = d.getDay(); // Sunday is 0
    d.setDate(d.getDate() - day);
    return d;
  }, [currentDate]);

  const endOfWeek = useMemo(() => {
    const d = new Date(startOfWeek);
    d.setDate(d.getDate() + 6);
    return d;
  }, [startOfWeek]);

  const daysInWeek = useMemo(() => {
    const days: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(startOfWeek);
      day.setDate(startOfWeek.getDate() + i);
      days.push(day);
    }
    return days;
  }, [startOfWeek]);

  // Yearly computation helper - aggregate monthly PnLs for the active calendar year
  const monthlyPnLs = useMemo(() => {
    const agg: number[] = Array(12).fill(0);
    const hasTrades: boolean[] = Array(12).fill(false);
    closedTrades.forEach(t => {
      if (t.exitDate) {
        const d = new Date(t.exitDate);
        if (d.getFullYear() === year) {
          const m = d.getMonth();
          agg[m] += t.pnl || 0;
          hasTrades[m] = true;
        }
      }
    });
    return { agg, hasTrades };
  }, [closedTrades, year]);

  // Aggregate daily PnLs
  const dailyPnLs = useMemo(() => {
    const agg: { [key: string]: number } = {};
    closedTrades.forEach(t => {
      if (t.exitDate) {
        const dStr = new Date(t.exitDate).toDateString();
        agg[dStr] = (agg[dStr] || 0) + (t.pnl || 0);
      }
    });
    return agg;
  }, [closedTrades]);

  // Shifts calendar date depending on active view mode
  const handlePrev = () => {
    if (calendarViewMode === "weekly") {
      const prev = new Date(currentDate);
      prev.setDate(prev.getDate() - 7);
      setCurrentDate(prev);
      setSelectedDay(null);
    } else if (calendarViewMode === "monthly") {
      setCurrentDate(new Date(year, month - 1, 1));
      setSelectedDay(null);
    } else {
      setCurrentDate(new Date(year - 1, month, 1));
      setSelectedDay(null);
      setSelectedMonthDate(null);
    }
  };

  const handleNext = () => {
    if (calendarViewMode === "weekly") {
      const next = new Date(currentDate);
      next.setDate(next.getDate() + 7);
      setCurrentDate(next);
      setSelectedDay(null);
    } else if (calendarViewMode === "monthly") {
      setCurrentDate(new Date(year, month + 1, 1));
      setSelectedDay(null);
    } else {
      setCurrentDate(new Date(year + 1, month, 1));
      setSelectedDay(null);
      setSelectedMonthDate(null);
    }
  };

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedDay(null);
  };
  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedDay(null);
  };

  // Export reports to standard downloadable CSV format
  const handleExportCSV = () => {
    if (closedTrades.length === 0) {
      alert("No closed trades to export yet.");
      return;
    }

    const headers = [
      "Symbol", 
      "Direction", 
      "Qty", 
      "Entry Price", 
      "Exit Price", 
      "Capital Deployed", 
      "PnL (₹)", 
      "ROI (%)", 
      "Strategy", 
      "Indicators", 
      "Tags", 
      "Entry Emotion", 
      "Exit Emotion", 
      "Entry Date", 
      "Exit Date", 
      "Notes"
    ];

    const rows = closedTrades.map(t => {
      const stratName = strategies.find(s => s.id === t.strategyId)?.name || "Discretionary";
      return [
        t.symbol,
        t.type,
        t.quantity,
        t.entryPrice,
        t.exitPrice || 0,
        t.capitalDeployed,
        t.pnl || 0,
        ((t.roi || 0)).toFixed(2),
        stratName,
        (t.indicators || []).join("; "),
        (t.tags || []).join("; "),
        t.emotion,
        t.exitEmotion || "Calm",
        t.entryDate,
        t.exitDate || "",
        (t.notes || "").replace(/,|\n/g, " ")
      ];
    });

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const filename = `TradeJournal_Export_${user.displayName.replace(/\s+/g, "")}_${new Date().toISOString().slice(0,10)}.csv`;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Invoke secure full-stack backend Gemini analysis endpoint
  const handleTriggerAI = async () => {
    setAiLoading(true);
    setAiError(null);
    setAiAnalysis(null);

    try {
      const response = await fetch("/api/analyze-journal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userProfile: user,
          trades: closedTrades,
          strategies: strategies
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to contact Gemini AI Server.");
      }

      const data = await response.json();
      setAiAnalysis(data.feedback);
    } catch (err: any) {
      console.error(err);
      setAiError(err.message || "Unable to analyze journal at this moment.");
    } finally {
      setAiLoading(false);
    }
  };

  // Filter logic
  const filteredClosedTrades = useMemo(() => {
    return closedTrades.filter(t => {
      // Search query filtering
      const matchSearch = 
        t.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (t.tags || []).some(tg => tg.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (t.notes || "").toLowerCase().includes(searchQuery.toLowerCase());

      // Strategy filters
      const matchStrategy = 
        selectedFilterStrategy === "all" || 
        t.strategyId === selectedFilterStrategy;

      // Calendar filter
      let matchCalendar = true;
      if (selectedDay) {
        const tradeExitDate = t.exitDate ? new Date(t.exitDate).toDateString() : "";
        matchCalendar = tradeExitDate === selectedDay.toDateString();
      } else if (selectedMonthDate) {
        if (t.exitDate) {
          const d = new Date(t.exitDate);
          matchCalendar = d.getFullYear() === selectedMonthDate.getFullYear() && d.getMonth() === selectedMonthDate.getMonth();
        } else {
          matchCalendar = false;
        }
      }

      return matchSearch && matchStrategy && matchCalendar;
    });
  }, [closedTrades, searchQuery, selectedFilterStrategy, selectedDay, selectedMonthDate]);

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Top Banner Action Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <BookOpen className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            Closed Positions & AI Coaching Suite
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Analyze historical statistics, export reports to CSV, check calendar performance, and invoke your AI model.
          </p>
        </div>

        <div className="flex gap-2 text-xs">
          <button
            onClick={handleExportCSV}
            className="w-[138px] h-[37px] flex items-center justify-center gap-1.5 font-semibold bg-white/40 dark:bg-white/5 text-slate-700 dark:text-slate-200 rounded-xl border border-white/40 dark:border-white/10 transition hover:bg-white/60 shadow-sm"
          >
            <Download className="h-4 w-4" />
            Export to CSV
          </button>

          <button
            onClick={handleTriggerAI}
            disabled={aiLoading}
            className="w-[138px] h-[37px] flex items-center justify-center gap-1 font-bold bg-indigo-600 hover:bg-indigo-550 disabled:bg-indigo-400 text-white rounded-xl shadow-lg shadow-indigo-150/25 cursor-pointer transition text-[10px] shrink-0"
          >
            {aiLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <BrainCircuit className="h-4 w-4" />
            )}
            {aiLoading ? "Coaching..." : "Analyze with AI Coach"}
          </button>
        </div>
      </div>

      {/* AI Analysis Display Panel */}
      {(aiLoading || aiAnalysis || aiError) && (
        <div className="bg-white/30 dark:bg-slate-950/40 backdrop-blur-xl border border-indigo-400/20 dark:border-indigo-600/10 p-6 rounded-3xl shadow-xl shadow-indigo-100/5 transition-all">
          <h3 className="text-sm font-bold text-indigo-900 dark:text-indigo-405 flex items-center gap-2 mb-3">
            <Sparkles className="h-4.5 w-4.5 text-indigo-500" />
            Institutional AI Risk Manager Coach AI Feedback
          </h3>

          {aiLoading && (
            <div className="py-8 flex flex-col items-center justify-center gap-3">
              <RefreshCw className="h-7 w-7 text-violet-500 animate-spin" />
              <p className="text-xs font-semibold text-violet-700 dark:text-violet-400">
                Gemini is synthesizing performance, tactics, emotional stress levels, and strategy compliance logs...
              </p>
            </div>
          )}

          {aiError && (
            <div className="p-3 bg-red-50 text-xs text-red-600 rounded flex gap-2 items-center">
              <BadgeAlert className="h-4 w-4" />
              <span>{aiError}</span>
            </div>
          )}

          {aiAnalysis && (
            <div className="prose prose-sm max-w-none text-xs leading-relaxed text-slate-800 dark:text-slate-200 max-h-[400px] overflow-y-auto p-4 bg-white/70 dark:bg-slate-900/60 rounded-xl border border-violet-100 dark:border-violet-900 select-text">
              <div className="markdown-body">
                <Markdown>{aiAnalysis}</Markdown>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Grid: Calendar View & Trade table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Calendar View Panel (Lighter theme, soft borders) */}
        <div className="lg:col-span-4 bg-white/30 dark:bg-slate-950/40 backdrop-blur-xl p-5 rounded-3xl border border-white/40 dark:border-white/10 shadow-lg shadow-indigo-100/5 relative">
          
          <div className="flex bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl mb-4 text-xs font-mono">
            {(["weekly", "monthly", "yearly"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => {
                  setCalendarViewMode(mode);
                  setSelectedDay(null);
                  setSelectedMonthDate(null);
                }}
                className={`flex-1 py-1 text-center font-bold capitalize transition-all rounded-lg cursor-pointer ${
                  calendarViewMode === mode
                    ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm"
                    : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1">
              <Calendar className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Performance Calendar
            </h3>
            <div className="flex items-center gap-1 text-slate-500">
              <button onClick={handlePrev} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded">
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="text-[10px] font-bold min-w-[110px] text-center dark:text-slate-200 whitespace-nowrap">
                {calendarViewMode === "weekly" && (
                  `${startOfWeek.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} - ${endOfWeek.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
                )}
                {calendarViewMode === "monthly" && (
                  `${monthNames[month]} ${year}`
                )}
                {calendarViewMode === "yearly" && (
                  `${year}`
                )}
              </span>
              <button onClick={handleNext} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded">
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Calendar Grid depending on CalendarViewMode */}
          {calendarViewMode === "weekly" && (
            <div className="grid grid-cols-7 gap-1 text-center text-[10px]">
              {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(d => (
                <span key={d} className="font-bold text-slate-400 py-1">{d}</span>
              ))}
              {daysInWeek.map((day, idx) => {
                const dStr = day.toDateString();
                const pnlValue = dailyPnLs[dStr] || 0;
                const hasTrades = dailyPnLs[dStr] !== undefined;
                const isSelected = selectedDay && selectedDay.toDateString() === dStr;

                let styleClasses = "relative h-14 flex flex-col justify-between p-1 rounded-lg border border-slate-100 dark:border-slate-880/40 select-none cursor-pointer transition ";

                if (isSelected) {
                  styleClasses += "ring-2 ring-teal-500 bg-teal-50/50 dark:bg-teal-950/20 ";
                } else if (hasTrades) {
                  if (pnlValue > 0) {
                    styleClasses += "bg-emerald-50 hover:bg-emerald-100/80 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 border-emerald-100 dark:border-emerald-900 ";
                  } else if (pnlValue < 0) {
                    styleClasses += "bg-rose-50 hover:bg-rose-100/80 dark:bg-rose-950/20 text-rose-800 dark:text-rose-300 border-rose-100 dark:border-rose-900 ";
                  } else {
                    styleClasses += "bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 ";
                  }
                } else {
                  styleClasses += "bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-850 ";
                }

                const isToday = new Date().toDateString() === dStr;
                if (isToday && !isSelected) {
                  styleClasses += "border-dashed border-slate-400 dark:border-slate-600 ";
                }

                return (
                  <div 
                    key={idx} 
                    onClick={() => setSelectedDay(isSelected ? null : day)}
                    className={styleClasses}
                  >
                    <div className="flex justify-between items-center leading-none">
                      <span className="font-bold text-[9px] text-slate-500 dark:text-slate-400">{day.getDate()}</span>
                      <span className="text-[7px] text-slate-400 uppercase font-bold">{day.toLocaleDateString(undefined, { month: 'short' })}</span>
                    </div>
                    {hasTrades ? (
                      <span className="text-[8px] font-black block overflow-hidden leading-tight truncate">
                        {pnlValue >= 0 ? "+" : ""}₹{Math.round(pnlValue)}
                      </span>
                    ) : (
                      <span className="text-[7.5px] font-medium text-slate-400 dark:text-slate-600 block leading-none">-</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {calendarViewMode === "monthly" && (
            <div className="grid grid-cols-7 gap-1 text-center text-[10px]">
              {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(d => (
                <span key={d} className="font-bold text-slate-400 py-1">{d}</span>
              ))}
              
              {/* Pad offset days */}
              {Array.from({ length: firstDayIndex }).map((_, idx) => (
                <span key={`pad-${idx}`} />
              ))}

              {/* Days in Month */}
              {daysInMonth.map((day, idx) => {
                const dStr = day.toDateString();
                const pnlValue = dailyPnLs[dStr] || 0;
                const hasTrades = dailyPnLs[dStr] !== undefined;

                const isSelected = selectedDay && selectedDay.toDateString() === dStr;

                let styleClasses = "relative h-11 flex flex-col justify-between p-1 rounded-lg border border-slate-100 dark:border-slate-800/40 select-none cursor-pointer transition ";

                if (isSelected) {
                  styleClasses += "ring-2 ring-teal-500 bg-teal-50/50 dark:bg-teal-950/20 ";
                } else if (hasTrades) {
                  if (pnlValue > 0) {
                    styleClasses += "bg-emerald-50 hover:bg-emerald-100/80 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 border-emerald-100 dark:border-emerald-900 ";
                  } else if (pnlValue < 0) {
                    styleClasses += "bg-rose-50 hover:bg-rose-100/80 dark:bg-rose-950/20 text-rose-800 dark:text-rose-300 border-rose-100 dark:border-rose-900 ";
                  } else {
                    styleClasses += "bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 ";
                  }
                } else {
                  styleClasses += "bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-850 ";
                }

                return (
                  <div 
                    key={idx} 
                    onClick={() => setSelectedDay(isSelected ? null : day)}
                    className={styleClasses}
                  >
                    <span className="font-bold text-[9px] text-slate-500 dark:text-slate-400">{day.getDate()}</span>
                    {hasTrades && (
                      <span className="text-[8px] font-bold block overflow-hidden leading-tight truncate font-sans">
                        {pnlValue >= 0 ? "+" : ""}₹{Math.round(pnlValue)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {calendarViewMode === "yearly" && (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-2 text-center">
                {monthNames.map((name, idx) => {
                  const monthStartDate = new Date(year, idx, 1);
                  const isSelected = selectedMonthDate && 
                    selectedMonthDate.getFullYear() === year && 
                    selectedMonthDate.getMonth() === idx;

                  const pnlValue = monthlyPnLs.agg[idx];
                  const hasTrades = monthlyPnLs.hasTrades[idx];

                  let styleClasses = "p-2 rounded-xl border flex flex-col justify-between h-14 select-none cursor-pointer transition-all text-left ";

                  if (isSelected) {
                    styleClasses += "ring-2 ring-teal-500 bg-teal-50/50 dark:bg-teal-950/20 border-teal-200 dark:border-teal-900 ";
                  } else if (hasTrades) {
                    if (pnlValue > 0) {
                      styleClasses += "bg-emerald-50 hover:bg-emerald-100/60 dark:bg-emerald-950/15 border-emerald-100 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300 ";
                    } else if (pnlValue < 0) {
                      styleClasses += "bg-rose-50 hover:bg-rose-100/60 dark:bg-rose-950/15 border-rose-100 dark:border-rose-900/50 text-rose-800 dark:text-rose-300 ";
                    } else {
                      styleClasses += "bg-slate-50 hover:bg-slate-100 border-slate-200 dark:border-slate-800 ";
                    }
                  } else {
                    styleClasses += "bg-white hover:bg-slate-50 dark:bg-slate-900 border-slate-100 dark:border-slate-800/40 text-slate-700 dark:text-slate-350 ";
                  }

                  return (
                    <div 
                      key={idx} 
                      onClick={() => {
                        if (isSelected) {
                          setSelectedMonthDate(null);
                        } else {
                          setSelectedMonthDate(monthStartDate);
                        }
                      }}
                      onDoubleClick={() => {
                        setCurrentDate(new Date(year, idx, 1));
                        setCalendarViewMode("monthly");
                        setSelectedMonthDate(null);
                        setSelectedDay(null);
                      }}
                      className={styleClasses}
                      title="Single-click to Filter. Double-click to view Month."
                    >
                      <div className="flex justify-between items-center leading-none">
                        <span className="font-bold text-[10px] uppercase tracking-wider">{name.substring(0, 3)}</span>
                        <span className="text-[7px] text-slate-450 dark:text-slate-550 font-bold font-mono">{year}</span>
                      </div>

                      <div>
                        {hasTrades ? (
                          <span className="text-[9px] font-black block leading-none mt-1 truncate">
                            {pnlValue >= 0 ? "+" : ""}₹{Math.round(pnlValue)}
                          </span>
                        ) : (
                          <span className="text-[8px] text-slate-400 dark:text-slate-600 block leading-none mt-1 font-mono">No trades</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="text-[8px] text-slate-400 dark:text-slate-500 italic text-center mt-1">
                *Single-click to filter list. Double-click to open month calendar grid.
              </p>
            </div>
          )}

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between text-[9px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded bg-emerald-500 inline-block" /> Green/Profit
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded bg-rose-500 inline-block" /> Red/Loss
            </span>
            <button 
              onClick={() => {
                setSelectedDay(null);
                setSelectedMonthDate(null);
              }}
              className="text-teal-600 hover:underline font-bold pointer-events-auto"
            >
              Clear calendar filter
            </button>
          </div>
        </div>

        {/* Closed Positions Table */}
        <div className="lg:col-span-8 bg-white/30 dark:bg-slate-950/40 backdrop-blur-xl rounded-3xl border border-white/40 dark:border-white/10 shadow-lg shadow-indigo-100/5 overflow-hidden flex flex-col">
          
          {/* Internal filters / search bar */}
          <div className="p-4 bg-white/20 dark:bg-slate-950/20 border-b border-white/20 dark:border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
            <div className="relative w-full md:w-64">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search Symbol, tags, notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs bg-white/50 dark:bg-slate-800/80 pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-400"
              />
            </div>

            <div className="flex gap-2 items-center text-xs">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={selectedFilterStrategy}
                onChange={(e) => setSelectedFilterStrategy(e.target.value)}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 py-1 px-2 rounded-lg"
              >
                <option value="all">All Strategies</option>
                {strategies.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          {selectedDay && (
            <div className="px-5 py-2.5 bg-sky-50 dark:bg-sky-950/20 text-sky-800 dark:text-sky-300 text-xs font-semibold flex justify-between items-center border-b border-slate-100 dark:border-slate-800">
              <span>Showing trades exited on {selectedDay.toDateString()}</span>
              <button 
                onClick={() => setSelectedDay(null)}
                className="text-[10px] bg-sky-100 hover:bg-sky-200 px-2 py-0.5 rounded text-sky-900"
              >
                Show All
              </button>
            </div>
          )}

          {filteredClosedTrades.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
              <HelpCircle className="h-8 w-8 text-slate-300" />
              <p className="font-semibold text-slate-500">No closed positions correspond to criteria</p>
              <p className="text-[10px] text-slate-400">Exited trades show here. Check Active Positions to close active trades.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/40 text-slate-400 font-medium border-b border-slate-100 dark:border-slate-800">
                    <th className="p-4">Symbol</th>
                    <th className="p-4">Direction</th>
                    <th className="p-4">Hold Timeline</th>
                    <th className="p-4">Entry / Exit Price</th>
                    <th className="p-4">PnL realized</th>
                    <th className="p-4">ROI (%)</th>
                    <th className="p-4">Emotions</th>
                    <th className="p-4">Indicators / Tags</th>
                    <th className="p-4 text-right">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredClosedTrades.map(trade => {
                    const strategyName = strategies.find(s => s.id === trade.strategyId)?.name || "Discretionary";
                    
                    return (
                      <tr key={trade.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-850 transition-colors">
                        <td className="p-4 font-bold text-slate-900 dark:text-white">
                          <div>
                            <span>{trade.symbol}</span>
                            <span className="block text-[9px] text-slate-400 leading-none font-medium mt-0.5">{strategyName}</span>
                          </div>
                        </td>
                        <td className="p-4 font-bold">
                          {trade.type === "LONG" ? (
                            <span className="text-emerald-600 block">🟢 LONG</span>
                          ) : (
                            <span className="text-rose-500 block">🔴 SHORT</span>
                          )}
                        </td>
                        <td className="p-4 text-slate-500">
                          <div className="flex flex-col text-[10px] leading-tight">
                            <span>Entry: {new Date(trade.entryDate).toLocaleDateString()}</span>
                            <span>Exit: {trade.exitDate ? new Date(trade.exitDate).toLocaleDateString() : "-"}</span>
                          </div>
                        </td>
                        <td className="p-4 font-mono">
                          <div className="text-[10px] text-slate-500 flex flex-col">
                            <span>Entry: ₹{trade.entryPrice.toFixed(2)}</span>
                            <span>Exit: ₹{trade.exitPrice?.toFixed(2)}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className={`font-bold font-mono text-[13px] ${
                            (trade.pnl || 0) >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"
                          }`}>
                            {(trade.pnl || 0) >= 0 ? "+" : ""}₹{trade.pnl?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </td>
                        <td className="p-4 font-mono font-bold">
                          <span className={(trade.pnl || 0) >= 0 ? "text-emerald-605 text-emerald-500" : "text-rose-550 text-rose-500"}>
                            {(trade.roi || 0) >= 0 ? "+" : ""}{trade.roi?.toFixed(1)}%
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex flex-col gap-0.5 text-[9px]">
                            <span className="bg-slate-100 border text-slate-600 px-1 py-0.1 rounded text-center">Entry: {trade.emotion}</span>
                            <span className="bg-teal-50 border border-teal-100 text-teal-700 px-1 py-0.1 rounded text-center">Exit: {trade.exitEmotion || "Calm"}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex flex-wrap gap-1 max-w-[150px]">
                            {trade.indicators.map(ind => (
                              <span key={ind} className="bg-teal-50 text-teal-700 dark:bg-teal-950/20 dark:text-teal-300 text-[8px] px-1 py-0.1 rounded">
                                {ind}
                              </span>
                            ))}
                            {trade.tags.map(tg => (
                              <span key={tg} className="bg-slate-100 text-slate-600 dark:bg-slate-850 dark:text-slate-300 text-[8px] px-1 py-0.1 rounded">
                                #{tg}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => onDeleteTrade(trade.id)}
                            className="text-red-400 hover:text-red-600"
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

      </div>

    </div>
  );
}
