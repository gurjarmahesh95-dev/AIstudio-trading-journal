import { useState, useMemo } from "react";
import { Trade, UserPreferences, Strategy } from "../types";
import { jsPDF } from "jspdf";
import Markdown from "react-markdown";
import { 
  FileText, 
  Calendar, 
  Layers, 
  Activity, 
  Download, 
  TrendingUp, 
  TrendingDown, 
  Compass, 
  Search, 
  Sparkles,
  HelpCircle,
  Brain,
  ShieldAlert,
  Zap,
  RotateCcw,
  CheckCircle2,
  BarChart2,
  BookOpen
} from "lucide-react";

interface AdvancedReportsProps {
  user: UserPreferences;
  trades: Trade[];
  strategies: Strategy[];
  onTriggerTutorial?: () => void;
}

export default function AdvancedReports({
  user,
  trades,
  strategies,
  onTriggerTutorial
}: AdvancedReportsProps) {
  // Filter settings
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [selectedStrategy, setSelectedStrategy] = useState<string>("all");
  const [selectedTradeType, setSelectedTradeType] = useState<string>("all");

  // AI report generation states
  const [reportType, setReportType] = useState<"comprehensive" | "risk" | "mindset" | "playbook" | "custom">("comprehensive");
  const [customBrief, setCustomBrief] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationStep, setGenerationStep] = useState<string>("");
  const [aiReportText, setAiReportText] = useState<string | null>(null);
  const [aiReportError, setAiReportError] = useState<string | null>(null);
  const [selectedReportTab, setSelectedReportTab] = useState<"insights" | "metrics_mock">("insights");

  const handleGenerateAIReport = async () => {
    setIsGenerating(true);
    setAiReportError(null);
    setGenerationStep("Aggregating filtered trade ledger records...");

    try {
      await new Promise(resolve => setTimeout(resolve, 800));
      setGenerationStep("Mapping trade entries to playbook strategy parameters...");
      await new Promise(resolve => setTimeout(resolve, 800));
      setGenerationStep("Correlating emotional states with stop-loss violations...");
      await new Promise(resolve => setTimeout(resolve, 1000));
      setGenerationStep("Inquiring Gemini AI specialized trading model...");

      let reportFocusPrompt = "";
      if (reportType === "risk") {
        reportFocusPrompt = "Provide an in-depth Risk & Capital Exposure audit. Focus on risk-to-reward metrics, drawdown patterns, stop-loss adherence, and capital usage efficiency.";
      } else if (reportType === "mindset") {
        reportFocusPrompt = "Provide an in-depth Trading Psychology & Mindset ledger. Analyze correlations between emotions (fear, greed, stress, euphoria) and outcome win/loss ratios.";
      } else if (reportType === "playbook") {
        reportFocusPrompt = "Provide a Playbook & Strategy Adherence review. Contrast trades aligned with pre-configured playbooks versus random, unmapped, or emotional discretionary executions.";
      } else if (reportType === "custom" && customBrief) {
        reportFocusPrompt = `Analyze the data with a special focus on this user request: "${customBrief}"`;
      } else {
        reportFocusPrompt = "Provide a Comprehensive Executive Trading Performance Audit covering metrics, psychology, key bottlenecks, and next steps.";
      }

      const response = await fetch("/api/analyze-journal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userProfile: {
            displayName: user.displayName,
            email: user.email,
            styles: [user.traderType],
            stylePreferences: reportFocusPrompt
          },
          trades: filteredTrades.slice(0, 50),
          strategies: strategies
        })
      });

      if (!response.ok) {
        throw new Error("Server failed to respond. Please make sure the GEMINI_API_KEY is configured in your secrets.");
      }

      setGenerationStep("Formatting performance scorecard layout...");
      const data = await response.json();
      await new Promise(resolve => setTimeout(resolve, 600));

      if (data.error) {
        throw new Error(data.error);
      }

      setAiReportText(data.feedback || "Report generated successfully.");
    } catch (err: any) {
      console.error(err);
      setAiReportError(err?.message || "Communication failure with the Gemini advisor gateway.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Filter Trades
  const filteredTrades = useMemo(() => {
    return trades.filter((t) => {
      // 1. Date filter
      if (startDate) {
        const start = new Date(startDate);
        const entry = new Date(t.entryDate);
        if (entry < start) return false;
      }
      if (endDate) {
        const end = new Date(endDate);
        const entry = new Date(t.entryDate);
        if (entry > end) return false;
      }

      // 2. Strategy Filter
      if (selectedStrategy !== "all") {
        if (t.strategyId !== selectedStrategy) return false;
      }

      // 3. Trade Type Filter
      if (selectedTradeType !== "all") {
        const typeMatch = t.tradeType || "swing"; // default
        if (typeMatch !== selectedTradeType) return false;
      }

      return true;
    });
  }, [trades, startDate, endDate, selectedStrategy, selectedTradeType]);

  // Subset Computations
  const stats = useMemo(() => {
    const total = filteredTrades.length;
    let wins = 0;
    let losses = 0;
    let totalPnl = 0;
    let totalCapitalDeployed = 0;
    let grossProfits = 0;
    let grossLosses = 0;

    filteredTrades.forEach((t) => {
      totalCapitalDeployed += t.capitalDeployed;
      if (t.status === "closed" && t.pnl !== undefined) {
        totalPnl += t.pnl;
        if (t.pnl > 0) {
          wins++;
          grossProfits += t.pnl;
        } else {
          losses++;
          grossLosses += Math.abs(t.pnl);
        }
      }
    });

    const activeCount = filteredTrades.filter(t => t.status === "active").length;
    const closedCount = total - activeCount;
    const winRate = closedCount > 0 ? (wins / closedCount) * 100 : 0;
    const profitFactor = grossLosses > 0 ? (grossProfits / grossLosses) : grossProfits > 0 ? 999 : 0;

    return {
      total,
      activeCount,
      closedCount,
      wins,
      losses,
      totalPnl,
      totalCapitalDeployed,
      winRate,
      profitFactor
    };
  }, [filteredTrades]);

  // Export filtered CSV format
  const handleExportCSV = () => {
    if (filteredTrades.length === 0) {
      alert("No trades found matching the current reporting filter criteria.");
      return;
    }

    const headers = [
      "Trade ID",
      "Symbol",
      "Direction",
      "Status",
      "Type",
      "Quantity",
      "Entry Price",
      "Exit Price",
      "Capital Deployed",
      "PnL ($)",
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

    const rows = filteredTrades.map((t) => {
      const stratName = strategies.find(s => s.id === t.strategyId)?.name || "Discretionary";
      return [
        t.id,
        t.symbol,
        t.type,
        t.status.toUpperCase(),
        t.tradeType || "swing",
        t.quantity,
        t.entryPrice,
        t.exitPrice || "",
        t.capitalDeployed,
        t.pnl !== undefined ? t.pnl : "",
        t.roi !== undefined ? t.roi.toFixed(2) : "",
        stratName,
        (t.indicators || []).join("; "),
        (t.tags || []).join("; "),
        t.emotion,
        t.exitEmotion || "",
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
    const filename = `TradeCraft_Report_${user.displayName.replace(/\s+/g, "") || "Trader"}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export filtered PDF report using jsPDF
  const handleExportPDF = () => {
    if (filteredTrades.length === 0) {
      alert("No trades found matching the current reporting filter criteria.");
      return;
    }

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });

    // Outer frame padding variables
    const marginX = 15;
    let currentY = 20;

    // Header Title Area
    doc.setFillColor(30, 41, 59); // Slate-800
    doc.rect(0, 0, 210, 38, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("TRADECRAFT AI", marginX, 15);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(203, 213, 225); // Slate-300
    doc.text("PREMIUM RISK & PERFORMANCE REPORT", marginX, 22);
    doc.text(`TRADER: ${user.displayName.toUpperCase()} (${user.email})`, marginX, 27);
    doc.text(`GENERATED ON: ${new Date().toLocaleString()}`, marginX, 32);

    // Decorative line
    doc.setDrawColor(99, 102, 241); // indigo-500
    doc.setLineWidth(1.5);
    doc.line(0, 38, 210, 38);

    currentY = 48;

    // Reporting Filter Criteria block
    doc.setTextColor(15, 23, 42); // slate-900
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("REPORT CONSTRAINTS & FILTER CRITERIA", marginX, currentY);
    currentY += 5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105); // slate-600

    const stratNameSelected = selectedStrategy === "all" ? "All Strategies" : (strategies.find(s => s.id === selectedStrategy)?.name || "Unknown");
    const styleLabelSelected = selectedTradeType === "all" ? "All Styles" : selectedTradeType.toUpperCase();
    const dateRangeLabel = `${startDate ? startDate : "Beginning"} to ${endDate ? endDate : "Current Time"}`;

    doc.text(`- Date Bound: ${dateRangeLabel}`, marginX + 3, currentY);
    doc.text(`- Strategy Selected: ${stratNameSelected}`, marginX + 80, currentY);
    currentY += 5;
    doc.text(`- Trade Category Style: ${styleLabelSelected}`, marginX + 3, currentY);
    doc.text(`- Base Portfolio Capital size: $${user.capital.toLocaleString()}`, marginX + 80, currentY);
    currentY += 12;

    // Executive Performance Metrics block
    doc.setFillColor(248, 250, 252); // slate-50 background card
    doc.rect(marginX, currentY, 180, 32, "F");
    doc.setDrawColor(226, 232, 240); // slate-200 border
    doc.setLineWidth(0.5);
    doc.rect(marginX, currentY, 180, 32, "S");

    // Metrics inside the card
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("EXECUTIVE PORTFOLIO STATISTICS", marginX + 5, currentY + 6);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);

    // Grid details
    doc.text("TOTAL TRADES MATCHED:", marginX + 5, currentY + 14);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(`${stats.total} (${stats.activeCount} Active / ${stats.closedCount} Closed)`, marginX + 55, currentY + 14);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text("WIN-RATE (CLOSED SET):", marginX + 5, currentY + 20);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(stats.winRate >= 50 ? 22 : 220, stats.winRate >= 50 ? 101 : 38, stats.winRate >= 50 ? 52 : 38); // green / red color
    doc.text(`${stats.winRate.toFixed(1)}%`, marginX + 55, currentY + 20);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text("NET GENERAL REALIZED PnL ($):", marginX + 105, currentY + 14);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(stats.totalPnl >= 0 ? 21 : 220, stats.totalPnl >= 0 ? 128 : 38, stats.totalPnl >= 0 ? 61 : 38);
    doc.text(`${stats.totalPnl >= 0 ? "+" : ""}$${stats.totalPnl.toLocaleString()}`, marginX + 160, currentY + 14);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text("PROFIT FACTOR SCORE:", marginX + 105, currentY + 20);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(stats.profitFactor === 999 ? "MAX (No Losses)" : stats.profitFactor.toFixed(2), marginX + 160, currentY + 20);

    currentY += 42;

    // Detailed logs table
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("SUBSET TRANSACTION ARCHIVES", marginX, currentY);
    currentY += 6;

    // Table Headers
    doc.setFillColor(30, 41, 59); // Slate-800
    doc.rect(marginX, currentY, 180, 7, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text("DATE", marginX + 2, currentY + 5);
    doc.text("SYMBOL", marginX + 26, currentY + 5);
    doc.text("DIR", marginX + 46, currentY + 5);
    doc.text("STYLE", marginX + 60, currentY + 5);
    doc.text("PLAYBOOK TYPE", marginX + 85, currentY + 5);
    doc.text("DEPLOYED", marginX + 130, currentY + 5);
    doc.text("NET PnL ($)", marginX + 158, currentY + 5);

    currentY += 7;

    // Table elements
    doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 23, 42);

    const maxItems = 18; // Limit page overflow for standard layout
    const printableItems = filteredTrades.slice(0, maxItems);

    printableItems.forEach((t, i) => {
      const rowY = currentY + (i * 6.5);
      
      // Zebra banding background style
      if (i % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(marginX, rowY, 180, 6.5, "F");
      }

      const dateShort = new Date(t.entryDate).toLocaleDateString("en-US", { month: "short", day: "numeric" });
      const stratShort = strategies.find(s => s.id === t.strategyId)?.name || "Discretionary";
      const styleLabel = (t.tradeType || "swing").toUpperCase();

      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text(dateShort, marginX + 2, rowY + 4.5);
      
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text(t.symbol, marginX + 26, rowY + 4.5);

      doc.setFont("helvetica", "semibold");
      doc.setTextColor(t.type === "LONG" ? 22 : 220, t.type === "LONG" ? 101 : 38, t.type === "LONG" ? 52 : 38);
      doc.text(t.type, marginX + 46, rowY + 4.5);

      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 116, 139);
      doc.text(styleLabel, marginX + 60, rowY + 4.5);

      const truncatedStrat = stratShort.length > 22 ? stratShort.substring(0, 20) + "..." : stratShort;
      doc.text(truncatedStrat, marginX + 85, rowY + 4.5);
      doc.text(`$${t.capitalDeployed.toLocaleString()}`, marginX + 130, rowY + 4.5);

      if (t.status === "closed" && t.pnl !== undefined) {
        doc.setFont("helvetica", "bold");
        doc.setTextColor(t.pnl >= 0 ? 21 : 220, t.pnl >= 0 ? 128 : 38, t.pnl >= 0 ? 61 : 38);
        doc.text(`${t.pnl >= 0 ? "+" : ""}$${t.pnl.toLocaleString()}`, marginX + 158, rowY + 4.5);
      } else {
        doc.setFont("helvetica", "normal");
        doc.setTextColor(100, 116, 139);
        doc.text("ACTIVE / OPEN", marginX + 158, rowY + 4.5);
      }
    });

    if (filteredTrades.length > maxItems) {
      const omitted = filteredTrades.length - maxItems;
      doc.setFont("helvetica", "italic");
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(`* Omitted ${omitted} additional transactions. Use CSV format to review complete historic databases.`, marginX + 2, currentY + (printableItems.length * 6.5) + 6);
    }

    // Dynamic coach recommendation lines on the bottom
    let recommendationY = currentY + (printableItems.length * 6.5) + 14;
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, recommendationY, marginX + 180, recommendationY);
    recommendationY += 6;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(99, 102, 241); // indigo
    doc.text("INSTITUTIONAL PERFORMANCE ADVICE", marginX, recommendationY);
    recommendationY += 4.5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);

    let tip = "";
    if (stats.winRate >= 55) {
      tip = "Your filtered setup adheres closely to high probabilistic ratios. Maintain standard profit-taking parameters and focus on incremental size scaling.";
    } else if (stats.winRate > 0 && stats.winRate < 50) {
      tip = "Your system has notable leaks. Tighten your stop-losses, avoid discretionary deviations (none strategy), and log emotional states to trace impulsive spikes.";
    } else {
      tip = "Ensure you align your trades to registered Strategy Playbooks and perform emotional checkups before clicking Buy/Sell triggers to filter out FOMO noise.";
    }
    doc.text(`Tip: ${tip}`, marginX, recommendationY, { maxWidth: 175 });

    // Save File
    const reportFilename = `TradeCraft_Report_${user.displayName.replace(/\s+/g, "") || "Premium"}_${new Date().toISOString().slice(0, 10)}.pdf`;
    doc.save(reportFilename);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Page Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <FileText className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            Advanced Performance Reporting
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Generate, filter, and export customized transaction logs and high-fidelity portfolio balance sheets.
          </p>
        </div>


      </div>

      {/* Grid of Filters & Executive Dashboard Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Filter Selection Card */}
        <div className="lg:col-span-4 bg-white/30 dark:bg-slate-950/40 backdrop-blur-xl p-5 rounded-3xl border border-white/40 dark:border-white/10 shadow-lg shadow-indigo-100/5 space-y-4">
          <div className="flex items-center gap-2 border-b border-white/20 dark:border-slate-800 pb-3">
            <Compass className="h-4.5 w-4.5 text-indigo-500" />
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider block">
              Customize Report Bounds
            </h3>
          </div>

          {/* Date range filters */}
          <div className="space-y-4">
            <div>
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                📅 Start Date Bound
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full text-xs p-2.5 bg-white/50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-1 focus:ring-indigo-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                📅 End Date Bound
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full text-xs p-2.5 bg-white/50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-1 focus:ring-indigo-400 focus:outline-none"
              />
            </div>

            {/* Trading strategy filters */}
            <div>
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                🧠 Strategy Playbook Filter
              </label>
              <select
                value={selectedStrategy}
                onChange={(e) => setSelectedStrategy(e.target.value)}
                className="w-full text-xs p-2.5 bg-white/50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-1 focus:ring-indigo-400 focus:outline-none"
              >
                <option value="all">All Strategies & Setup Rules</option>
                <option value="none">Discretionary / No Strategy Map</option>
                {strategies.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Trade Type Filter */}
            <div>
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                📈 Category Style (Trade Type)
              </label>
              <select
                value={selectedTradeType}
                onChange={(e) => setSelectedTradeType(e.target.value)}
                className="w-full text-xs p-2.5 bg-white/50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-1 focus:ring-indigo-400 focus:outline-none"
              >
                <option value="all">All Style Mappings</option>
                <option value="intraday">Intraday (Day Trades)</option>
                <option value="swing">Swing Trading Holding</option>
                <option value="fno">Futures & Options (FnO)</option>
                <option value="investor">Long-Term Investment</option>
              </select>
            </div>

            {/* Export actions container */}
            <div className="pt-4 border-t border-white/25 dark:border-slate-800 grid grid-cols-2 gap-2.5">
              <button
                onClick={handleExportCSV}
                className="flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase bg-white/40 dark:bg-white/5 text-slate-700 dark:text-slate-200 py-2.5 rounded-xl border border-white/40 dark:border-white/10 transition hover:bg-white/60 shadow-sm cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Raw CSV
              </button>
              
              <button
                onClick={handleExportPDF}
                className="flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase bg-indigo-600 hover:bg-indigo-550 text-white py-2.5 rounded-xl shadow-lg shadow-indigo-150/10 cursor-pointer transition"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Premium PDF
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic reporting stats & table list */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Statistics summary card row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            
            <div className="bg-white/30 dark:bg-slate-950/40 backdrop-blur-xl p-4.5 rounded-3xl border border-white/40 dark:border-white/10 shadow-lg shadow-indigo-100/5">
              <span className="text-[10px] font-semibold text-slate-400 block uppercase tracking-wider">Matched Count</span>
              <span className="text-xl font-bold text-slate-900 dark:text-white block mt-1">{stats.total}</span>
              <span className="text-[9px] text-slate-400 mt-0.5 block">{stats.activeCount} Open / {stats.closedCount} Closed</span>
            </div>

            <div className="bg-white/30 dark:bg-slate-950/40 backdrop-blur-xl p-4.5 rounded-3xl border border-white/40 dark:border-white/10 shadow-lg shadow-indigo-100/5">
              <span className="text-[10px] font-semibold text-slate-400 block uppercase tracking-wider">Win-Rate</span>
              <span className={`text-xl font-bold block mt-1 ${stats.winRate >= 50 ? "text-emerald-500" : "text-rose-500"}`}>
                {stats.winRate.toFixed(1)}%
              </span>
              <span className="text-[9px] text-slate-400 mt-0.5 block">{stats.wins} Wins / {stats.losses} Losses</span>
            </div>

            <div className="bg-white/30 dark:bg-slate-950/40 backdrop-blur-xl p-4.5 rounded-3xl border border-white/40 dark:border-white/10 shadow-lg shadow-indigo-100/5">
              <span className="text-[10px] font-semibold text-slate-400 block uppercase tracking-wider">Net Subset PnL</span>
              <span className={`text-xl font-bold block mt-1 ${stats.totalPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                {stats.totalPnl >= 0 ? "+" : ""}${stats.totalPnl.toLocaleString()}
              </span>
              <span className="text-[9px] text-slate-400 mt-0.5 block">Sum of realized subsets</span>
            </div>

            <div className="bg-white/30 dark:bg-slate-950/40 backdrop-blur-xl p-4.5 rounded-3xl border border-white/40 dark:border-white/10 shadow-lg shadow-indigo-100/5">
              <span className="text-[10px] font-semibold text-slate-400 block uppercase tracking-wider">Profit Factor</span>
              <span className="text-xl font-bold text-indigo-600 dark:text-indigo-400 block mt-1">
                {stats.profitFactor === 999 ? "∞ Max" : stats.profitFactor.toFixed(2)}
              </span>
              <span className="text-[9px] text-slate-400 mt-0.5 block">Gross wins vs gross losses</span>
            </div>
          </div>

          {/* AI Report Generation Engine & Menu */}
          <div className="bg-white/30 dark:bg-slate-950/40 backdrop-blur-xl rounded-3xl border border-white/40 dark:border-white/10 shadow-lg shadow-indigo-100/5 overflow-hidden flex flex-col">
            
            {/* Header */}
            <div className="px-5 py-4 border-b border-white/20 dark:border-slate-850/80 flex justify-between items-center bg-white/5 dark:bg-slate-950/20">
              <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <Brain className="h-4 w-4 text-indigo-600 dark:text-indigo-400 animate-pulse" />
                AI Intelligent Trading Advisor
              </span>
              <span className="text-[10px] text-slate-400 font-mono">powered by gemini-3.5-flash</span>
            </div>

            {/* Error indicators */}
            {aiReportError && (
              <div className="m-4 p-4 bg-rose-50 dark:bg-rose-950/15 border border-rose-100 dark:border-rose-900/35 rounded-2xl flex gap-3 items-start">
                <ShieldAlert className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-rose-700 dark:text-rose-400">Advisor System Error</h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-350 mt-1">{aiReportError}</p>
                </div>
              </div>
            )}

            {/* Live generation spinner with progress steps */}
            {isGenerating ? (
              <div className="p-12 text-center space-y-6 flex flex-col items-center justify-center min-h-[420px]">
                <div className="relative h-16 w-16 mb-2">
                  <div className="absolute inset-0 rounded-full border-4 border-indigo-150 dark:border-indigo-950 animate-pulse" />
                  <div className="absolute inset-0 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin" />
                  <Brain className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-6 w-6 text-indigo-600 dark:text-indigo-400 animate-bounce" />
                </div>
                
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-800 dark:text-white uppercase tracking-widest animate-pulse">Generating Report</p>
                  <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-mono font-bold leading-normal">{generationStep}</p>
                </div>

                <div className="w-full max-w-xs h-1.5 bg-slate-100 dark:bg-slate-900 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-indigo-500 to-teal-500 rounded-full animate-pulse" style={{ width: '100%' }} />
                </div>
                
                <p className="text-[10px] text-slate-400 max-w-xs leading-normal">
                  We are aggregating {filteredTrades.length} trade records under current filter constraints to run specialized metrics reviews. This may take up to 5-10 seconds.
                </p>
              </div>
            ) : aiReportText ? (
              
              /* AI Report Complete Viewer & Dashboard Mock Containers */
              <div className="p-6 space-y-6 min-h-[420px]">
                
                {/* Visual Report Controls & tabs */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-white/20 dark:border-slate-800 pb-4">
                  <div className="flex gap-2 bg-slate-205 dark:bg-slate-900/40 p-1 rounded-xl text-xs font-mono">
                    <button
                      type="button"
                      onClick={() => setSelectedReportTab("insights")}
                      className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                        selectedReportTab === "insights"
                          ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-450 shadow-sm"
                          : "text-slate-450 hover:text-slate-700 dark:hover:text-slate-300"
                      }`}
                    >
                      💡 Narrative Insights
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedReportTab("metrics_mock")}
                      className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                        selectedReportTab === "metrics_mock"
                          ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-450 shadow-sm"
                          : "text-slate-450 hover:text-slate-700 dark:hover:text-slate-300"
                      }`}
                    >
                      📊 Visual Blueprint
                      <span className="text-[8px] bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400 px-1.5 py-0.5 rounded uppercase font-sans">Later</span>
                    </button>
                  </div>

                  <button
                    onClick={() => setAiReportText(null)}
                    className="flex items-center gap-1.5 text-[10px] font-extrabold text-slate-505 hover:text-slate-800 dark:hover:text-white uppercase transition cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Configure New Report
                  </button>
                </div>

                {/* Sub Tab: Narrative Insights */}
                {selectedReportTab === "insights" && (
                  <div className="space-y-4 animate-fade-in text-slate-800 dark:text-slate-200">
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="h-4.5 w-4.5 text-amber-500" />
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">Gemini Performance Report</h4>
                    </div>
                    
                    <div className="prose prose-sm dark:prose-invert max-w-none text-xs leading-relaxed space-y-3">
                      <div className="markdown-body">
                        <Markdown>{aiReportText}</Markdown>
                      </div>
                    </div>
                  </div>
                )}

                {/* Sub Tab: Future Visual Analytics framework placeholder */}
                {selectedReportTab === "metrics_mock" && (
                  <div className="space-y-6 animate-fade-in">
                    
                    <div className="p-4 bg-indigo-50/20 dark:bg-indigo-950/10 border border-indigo-150/40 dark:border-indigo-900/15 rounded-2xl">
                      <div className="flex gap-2.5 items-start">
                        <Layers className="h-5 w-5 text-indigo-500 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-xs font-bold text-slate-805 dark:text-white leading-snug">Future Dashboard Canvas Container</h4>
                          <p className="text-[10px] text-slate-450 mt-1 leading-relaxed">
                            This container is reserved for dynamic custom visual analytics, heatmaps, and correlation matrix scatter charts. Once you provide the specific visualization logic, we will bind it directly here.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Highly polished mock dashboard frames */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      
                      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border border-slate-150 dark:border-slate-850 rounded-2xl flex flex-col gap-2">
                        <div className="flex justify-between items-center">
                          <span className="text-[10.5px] font-bold text-slate-505 dark:text-slate-450">Drawdown Curve Map</span>
                          <span className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse"></span>
                        </div>
                        <div className="h-24 bg-white/45 dark:bg-slate-950/40 rounded-xl flex items-end justify-between p-3 gap-1 border border-slate-150 dark:border-slate-800">
                          <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-t-sm h-1/4" />
                          <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-t-sm h-1/3" />
                          <div className="w-full bg-rose-450/40 dark:bg-rose-950/40 rounded-t-sm h-2/3" />
                          <div className="w-full bg-indigo-400/40 dark:bg-indigo-950/60 rounded-t-sm h-2/5" />
                          <div className="w-full bg-emerald-555/50 dark:bg-emerald-950/80 rounded-t-sm h-4/5" />
                          <div className="w-full bg-emerald-600 dark:bg-emerald-555 rounded-t-sm h-[94%]" />
                        </div>
                        <span className="text-[9px] text-center text-slate-400 mt-1">Simulated Max drawdown risk metric sequence</span>
                      </div>

                      <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border border-slate-150 dark:border-slate-850 rounded-2xl flex flex-col gap-2">
                        <div className="flex justify-between items-center">
                          <span className="text-[10.5px] font-bold text-slate-505 dark:text-slate-450">Psychological Stress Scatter</span>
                          <span className="text-[9.5px] text-emerald-505 font-bold">Safe Correlates</span>
                        </div>
                        
                        <div className="h-24 bg-white/45 dark:bg-slate-950/40 rounded-xl relative p-3 border border-slate-150 dark:border-slate-800 flex items-center justify-center overflow-hidden">
                          <div className="absolute top-4 left-6 h-2 w-2 bg-rose-500 rounded-full animate-ping" />
                          <div className="absolute top-4 left-6 h-2 w-2 bg-rose-500 rounded-full" />
                          
                          <div className="absolute top-12 left-16 h-3 w-3 bg-yellow-450 rounded-full opacity-60 animate-bounce" />
                          <div className="absolute top-16 left-32 h-2.5 w-2.5 bg-indigo-500 rounded-full" />
                          <div className="absolute top-6 left-28 h-4 w-4 bg-emerald-400 rounded-full animate-pulse" />
                          <div className="absolute top-18 left-12 h-1.5 w-1.5 bg-emerald-300 rounded-full" />
                          <div className="absolute top-8 left-40 h-2 w-2 bg-amber-500 rounded-full" />
                          
                          <div className="absolute bottom-1 left-0 right-0 h-px bg-slate-200 dark:bg-slate-800" />
                          <div className="absolute bottom-0 left-4 top-0 w-px bg-slate-200 dark:bg-slate-800" />
                        </div>
                        
                        <span className="text-[9px] text-center text-slate-400 mt-1">Fear vs Deployed size coordinate correlation</span>
                      </div>

                    </div>
                  </div>
                )}

              </div>
            ) : (
              
              /* Default state: reports option menu selector grid */
              <div className="p-5 sm:p-6 space-y-6">
                
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-150 uppercase tracking-wider">AI Analysis Preset Suite</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Select a performance diagnostic focus preset. Our system will analyze your {filteredTrades.length} matched database records to isolate leak factors, emotional triggers, and optimized playbook trends.
                  </p>
                </div>

                {/* Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  {/* Comprehensive Option */}
                  <button
                    type="button"
                    onClick={() => setReportType("comprehensive")}
                    className={`p-4 text-left rounded-2xl border transition hover:bg-slate-50/50 dark:hover:bg-slate-900/10 cursor-pointer flex gap-3.5 items-start ${
                      reportType === "comprehensive"
                        ? "bg-indigo-50/20 dark:bg-indigo-950/20 border-indigo-500/60 dark:border-indigo-400/50 text-slate-900 dark:text-white"
                        : "bg-white/40 dark:bg-slate-950/20 border-slate-205 dark:border-slate-850 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <div className={`p-2 rounded-xl border shrink-0 ${
                      reportType === "comprehensive" 
                        ? "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400" 
                        : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400"
                    }`}>
                      <CheckCircle2 className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <span className="block text-xs font-bold font-sans leading-none mb-1">Executive Performance Audit</span>
                      <span className="block text-[10px] text-slate-400 leading-normal">
                        Calculates drawdown indices, profit factor thresholds, and provides institutional-level strategy suggestions.
                      </span>
                    </div>
                  </button>

                  {/* Risk Exposure audit */}
                  <button
                    type="button"
                    onClick={() => setReportType("risk")}
                    className={`p-4 text-left rounded-2xl border transition hover:bg-slate-50/50 dark:hover:bg-slate-900/10 cursor-pointer flex gap-3.5 items-start ${
                      reportType === "risk"
                        ? "bg-indigo-50/20 dark:bg-indigo-950/20 border-indigo-500/60 dark:border-indigo-400/50 text-slate-900 dark:text-white"
                        : "bg-white/40 dark:bg-slate-950/20 border-slate-205 dark:border-slate-850 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <div className={`p-2 rounded-xl border shrink-0 ${
                      reportType === "risk" 
                        ? "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400" 
                        : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400"
                    }`}>
                      <Zap className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <span className="block text-xs font-bold font-sans leading-none mb-1">Risk Exposure & Drawdown Audit</span>
                      <span className="block text-[10px] text-slate-400 leading-normal">
                        Monitors stop-loss discipline, position-sizing parameters, averages, and capital allocation efficiencies.
                      </span>
                    </div>
                  </button>

                  {/* Mindset & Psychology ledger */}
                  <button
                    type="button"
                    onClick={() => setReportType("mindset")}
                    className={`p-4 text-left rounded-2xl border transition hover:bg-slate-50/50 dark:hover:bg-slate-900/10 cursor-pointer flex gap-3.5 items-start ${
                      reportType === "mindset"
                        ? "bg-indigo-50/20 dark:bg-indigo-950/20 border-indigo-500/60 dark:border-indigo-400/50 text-slate-900 dark:text-white"
                        : "bg-white/40 dark:bg-slate-950/20 border-slate-205 dark:border-slate-850 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <div className={`p-2 rounded-xl border shrink-0 ${
                      reportType === "mindset" 
                        ? "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400" 
                        : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400"
                    }`}>
                      <Brain className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <span className="block text-xs font-bold font-sans leading-none mb-1">Trading Mindset & Psychology Ledger</span>
                      <span className="block text-[10px] text-slate-400 leading-normal">
                        Maps specific emotional overlays (Greed, Fear, Euphoria) directly to trade outcomes to highlight mental leaks.
                      </span>
                    </div>
                  </button>

                  {/* Playbook strategy adherence map */}
                  <button
                    type="button"
                    onClick={() => setReportType("playbook")}
                    className={`p-4 text-left rounded-2xl border transition hover:bg-slate-50/50 dark:hover:bg-slate-900/10 cursor-pointer flex gap-3.5 items-start ${
                      reportType === "playbook"
                        ? "bg-indigo-50/20 dark:bg-indigo-950/20 border-indigo-500/60 dark:border-indigo-400/50 text-slate-900 dark:text-white"
                        : "bg-white/40 dark:bg-slate-950/20 border-slate-205 dark:border-slate-850 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <div className={`p-2 rounded-xl border shrink-0 ${
                      reportType === "playbook" 
                        ? "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400" 
                        : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400"
                    }`}>
                      <BookOpen className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <span className="block text-xs font-bold font-sans leading-none mb-1">Playbook Strategy Adherence Map</span>
                      <span className="block text-[10px] text-slate-400 leading-normal">
                        Compares standard registered trade strategies versus impulsive discretionary logs to review consistency.
                      </span>
                    </div>
                  </button>

                </div>

                {/* Custom Prompt Box option */}
                <div className={`p-4 rounded-2xl border transition-all ${
                  reportType === "custom"
                    ? "bg-indigo-50/25 dark:bg-indigo-950/20 border-indigo-550/50 dark:border-indigo-455/40"
                    : "bg-slate-50/30 dark:bg-slate-950/10 border-slate-200 dark:border-slate-850"
                }`}>
                  <label 
                    onClick={() => setReportType("custom")}
                    className="flex items-center gap-2.5 cursor-pointer select-none"
                  >
                    <input 
                      type="radio" 
                      name="report_preset" 
                      checked={reportType === "custom"}
                      onChange={() => setReportType("custom")}
                      className="accent-indigo-600 h-4 w-4 shrink-0" 
                    />
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-slate-850 dark:text-white flex items-center gap-1.5 leading-none">
                        <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                        Custom AI Query Parameters Brief
                      </span>
                      <span className="text-[9.5px] text-slate-405 mt-1">Specify custom criteria focusing on specific symbols, sessions, dates, or setups.</span>
                    </div>
                  </label>
                  
                  {reportType === "custom" && (
                    <div className="mt-3 animate-fade-in">
                      <textarea
                        value={customBrief}
                        onChange={(e) => setCustomBrief(e.target.value)}
                        placeholder="e.g., Analyze corporate PnL statistics for AAPL trades done after midday stress spikes, contrasting outcomes with predefined strategies."
                        className="w-full text-xs p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-1 focus:ring-indigo-400 focus:outline-none min-h-[55px] font-sans text-slate-850 dark:text-slate-100"
                      />
                    </div>
                  )}
                </div>

                {/* Trigger Button container */}
                <div className="pt-3 border-t border-white/20 dark:border-slate-800 flex justify-end">
                  <button
                    onClick={handleGenerateAIReport}
                    disabled={filteredTrades.length === 0}
                    className={`w-full sm:w-auto px-6 py-3 font-extrabold text-xs uppercase tracking-wider rounded-2xl transition shadow-lg flex items-center justify-center gap-2 cursor-pointer ${
                      filteredTrades.length === 0
                        ? "bg-slate-205 text-slate-400 border border-slate-300 dark:bg-slate-900 dark:border-slate-850 cursor-not-allowed shadow-none"
                        : "bg-indigo-600 hover:bg-indigo-555 text-white shadow-indigo-150/10"
                    }`}
                  >
                    <Sparkles className="h-4.5 w-4.5 animate-pulse" />
                    Compile Live AI Trading Report ({filteredTrades.length} Trades)
                  </button>
                </div>

              </div>
            )}

          </div>
        </div>

      </div>

    </div>
  );
}
