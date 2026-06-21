import { UserPreferences } from "../types";
import { 
  Sun, 
  Moon, 
  TrendingUp, 
  LogOut, 
  User, 
  Sliders, 
  LineChart, 
  CalendarDays, 
  Briefcase,
  Layers,
  FileText,
  Plus
} from "lucide-react";

interface HeaderProps {
  user: UserPreferences;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  onSignOut: () => void;
  onTriggerQuickHub?: () => void;
}

export default function Header({ 
  user, 
  activeTab, 
  setActiveTab, 
  darkMode, 
  setDarkMode, 
  onSignOut,
  onTriggerQuickHub
}: HeaderProps) {
  
  const getTraderTypeBadge = (type: string) => {
    switch (type) {
      case "intraday":
        return "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900";
      case "swing":
        return "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-900";
      case "fno":
        return "bg-red-100 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900";
      case "investor":
        return "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900";
      default:
        return "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-900 dark:text-slate-300";
    }
  };

  const getTraderTypeLabel = (type: string) => {
    switch (type) {
      case "intraday": return "Intraday Trader";
      case "swing": return "Swing Trader";
      case "fno": return "FnO Specialist";
      case "investor": return "Investor";
      default: return "Retail Trader";
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/30 dark:bg-slate-950/40 backdrop-blur-xl border-b border-white/40 dark:border-white/10 shadow-lg shadow-indigo-100/5 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          
          {/* Logo Brand / Icon */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200/40 dark:shadow-none">
              <TrendingUp className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-slate-900 dark:text-white text-base tracking-tight leading-none block">
                TradeCraft AI
              </span>
            </div>
          </div>

          {/* Navigation Links for Large Screens */}
          <nav className="hidden md:flex space-x-2">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold tracking-wide transition-all ${
                activeTab === "dashboard"
                  ? "bg-white/60 dark:bg-white/10 text-indigo-700 dark:text-indigo-400 font-bold shadow-sm border border-white/40 dark:border-white/10 rounded-xl"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-white/30 dark:hover:bg-slate-900/30 rounded-xl"
              }`}
            >
              <LineChart className="h-4 w-4" />
              Dashboard
            </button>

            <button
              onClick={() => setActiveTab("active")}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold tracking-wide transition-all ${
                activeTab === "active"
                  ? "bg-white/60 dark:bg-white/10 text-indigo-700 dark:text-indigo-400 font-bold shadow-sm border border-white/40 dark:border-white/10 rounded-xl"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-white/30 dark:hover:bg-slate-900/30 rounded-xl"
              }`}
            >
              <Plus className="h-4 w-4 stroke-[2.5px]" />
              Trade Log
            </button>

            <button
              onClick={() => setActiveTab("closed")}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold tracking-wide transition-all ${
                activeTab === "closed"
                  ? "bg-white/60 dark:bg-white/10 text-indigo-700 dark:text-indigo-400 font-bold shadow-sm border border-white/40 dark:border-white/10 rounded-xl"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-white/30 dark:hover:bg-slate-900/30 rounded-xl"
              }`}
            >
              <CalendarDays className="h-4 w-4" />
              Analytics
            </button>

            <button
              onClick={() => setActiveTab("reports")}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold tracking-wide transition-all ${
                activeTab === "reports"
                  ? "bg-white/60 dark:bg-white/10 text-indigo-700 dark:text-indigo-400 font-bold shadow-sm border border-white/40 dark:border-white/10 rounded-xl"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-white/30 dark:hover:bg-slate-900/30 rounded-xl"
              }`}
            >
              <FileText className="h-4 w-4" />
              AI Reports
            </button>

            <button
              onClick={() => setActiveTab("profile")}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold tracking-wide transition-all ${
                activeTab === "profile"
                  ? "bg-white/60 dark:bg-white/10 text-indigo-700 dark:text-indigo-400 font-bold shadow-sm border border-white/40 dark:border-white/10 rounded-xl"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-white/30 dark:hover:bg-slate-900/30 rounded-xl"
              }`}
            >
              <Layers className="h-4 w-4" />
              Profile & Strategies
            </button>
          </nav>

          {/* Action Controllers: Profile Dropdown/Bages & Settings togglers */}
          <div className="flex items-center gap-3">
            
            {/* Custom preference badge */}
            <span className={`hidden sm:inline-flex text-[10px] uppercase tracking-wider font-semibold border px-2.5 py-1 rounded-full ${getTraderTypeBadge(user.traderType)}`}>
              {getTraderTypeLabel(user.traderType)}
            </span>



            {/* Light/Dark Toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-800 transition"
              title="Toggle Theme"
            >
              {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Profile Dropdown & Signout Option */}
            <div className="flex items-center gap-2 border-l border-slate-200 dark:border-slate-800 pl-3">
              <div className="hidden lg:block text-right">
                <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight">
                  {user.displayName}
                </span>
                <span className="block text-[9px] text-slate-400">
                  {user.email}
                </span>
              </div>
              <button
                onClick={onSignOut}
                className="p-2 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-950/50 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/50 transition-all"
                title="Log Out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>

          </div>

        </div>

      </div>
    </header>
  );
}
