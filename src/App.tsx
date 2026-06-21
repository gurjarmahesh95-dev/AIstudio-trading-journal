import { useState, useEffect } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { collection, doc, query, where, onSnapshot, addDoc, updateDoc, deleteDoc, setDoc, getDoc } from "firebase/firestore";
import { auth, db, handleFirestoreError, OperationType } from "./firebase";
import { Trade, UserPreferences, Strategy, Emotion } from "./types";
import AuthScreen from "./components/AuthScreen";
import Header from "./components/Header";
import Dashboard from "./components/Dashboard";
import ActivePositions from "./components/ActivePositions";
import ClosedPositions from "./components/ClosedPositions";
import UserProfile from "./components/UserProfile";
import AdvancedReports from "./components/AdvancedReports";
import OnboardingTutorial from "./components/OnboardingTutorial";
import QuickTradeHubModal from "./components/QuickTradeHubModal";
import { Home, CalendarDays, CheckSquare, Clock, User, Plus } from "lucide-react";

// Demo Preset Sample Playbook & Logs
const PRESET_STRATEGIES: Strategy[] = [
  {
    id: "strat-1",
    userId: "demo",
    name: "VWAP Pullback Playbook",
    description: "Buying breakout high-relative-volume tickers pullback to the 20-period VWAP band.",
    createdAt: new Date().toISOString()
  },
  {
    id: "strat-2",
    userId: "demo",
    name: "Golden Cross Retest",
    description: "Taking entries on 50/200 EMA crossovers with candle volume validation.",
    createdAt: new Date().toISOString()
  }
];

const PRESET_TRADES: Trade[] = [
  {
    id: "trade-1",
    userId: "demo",
    symbol: "RELIANCE",
    type: "LONG",
    entryPrice: 2940.00,
    exitPrice: 3110.00,
    quantity: 50,
    entryDate: "2026-06-02T09:30:00.000Z",
    exitDate: "2026-06-12T15:45:00.000Z",
    status: "closed",
    emotion: "Calm",
    exitEmotion: "Happy",
    strategyId: "strat-1",
    indicators: ["VWAP", "EMA-20"],
    tags: ["breakout", "nse"],
    notes: "Perfect daily cross setup, followed original risk target of ₹2910 closely.",
    capitalDeployed: 147000,
    pnl: 8500,
    roi: 5.78,
    tradeType: "swing"
  },
  {
    id: "trade-2",
    userId: "demo",
    symbol: "TCS",
    type: "SHORT",
    entryPrice: 3820.00,
    exitPrice: 3710.00,
    quantity: 30,
    entryDate: "2026-06-03T10:15:00.000Z",
    exitDate: "2026-06-05T14:30:00.000Z",
    status: "closed",
    emotion: "Impulsive",
    exitEmotion: "Fearful",
    strategyId: "none",
    indicators: ["RSI"],
    tags: ["earnings", "high-risk"],
    notes: "Felt FOMO. Traveled against SMA. Exited prematurely on high stress.",
    capitalDeployed: 114600,
    pnl: 3300,
    roi: 2.88,
    tradeType: "intraday"
  },
  {
    id: "trade-3",
    userId: "demo",
    symbol: "INFY",
    type: "LONG",
    entryPrice: 1480.00,
    exitPrice: 1565.00,
    quantity: 100,
    entryDate: "2026-06-07T09:45:00.000Z",
    exitDate: "2026-06-15T16:00:00.000Z",
    status: "closed",
    emotion: "Confident",
    exitEmotion: "Greedy",
    strategyId: "strat-1",
    indicators: ["VWAP", "EMA-20"],
    tags: ["it-sector", "breakout"],
    notes: "Rode the macro IT sector surge nicely. VWAP pullbacks held level perfectly.",
    capitalDeployed: 148000,
    pnl: 8500,
    roi: 5.74,
    tradeType: "swing"
  },
  {
    id: "trade-4",
    userId: "demo",
    symbol: "NIFTY",
    type: "LONG",
    entryPrice: 23250.00,
    exitPrice: 23010.00,
    quantity: 50,
    entryDate: "2026-06-09T22:00:00.000Z",
    exitDate: "2026-06-11T08:00:00.000Z",
    status: "closed",
    emotion: "Greedy",
    exitEmotion: "Stressed",
    strategyId: "strat-2",
    indicators: ["MACD", "EMA-200"],
    tags: ["index-fno"],
    notes: "Got shook out by overnight global volatility. Position size was slightly too high.",
    capitalDeployed: 1162500,
    pnl: -12000,
    roi: -1.03,
    tradeType: "intraday"
  },
  {
    id: "trade-5",
    userId: "demo",
    symbol: "TATAMOTORS",
    type: "LONG",
    entryPrice: 960.00,
    exitPrice: 998.00,
    quantity: 200,
    entryDate: "2026-06-14T11:00:00.000Z",
    exitDate: "2026-06-18T15:00:00.000Z",
    status: "closed",
    emotion: "Calm",
    exitEmotion: "Calm",
    strategyId: "strat-2",
    indicators: ["EMA-200"],
    tags: ["auto-sector", "support"],
    notes: "Standard support play. Good R:R setup.",
    capitalDeployed: 192000,
    pnl: 7600,
    roi: 3.96,
    tradeType: "swing"
  },
  {
    id: "trade-6",
    userId: "demo",
    symbol: "NIFTY",
    type: "LONG",
    entryPrice: 23200,
    quantity: 50,
    entryDate: "2026-06-19T09:15:00.000Z",
    status: "active",
    emotion: "Calm",
    strategyId: "strat-2",
    indicators: ["VWAP", "MACD"],
    tags: ["index", "fno"],
    notes: "Active positional holding. Strong index bid today.",
    capitalDeployed: 1160000,
    tradeType: "fno"
  }
];

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserPreferences | null>(null);
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [darkMode, setDarkMode] = useState<boolean>(false);

  // Active / Cached Data States
  const [trades, setTrades] = useState<Trade[]>([]);
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [isDemo, setIsDemo] = useState<boolean>(false);

  // Interactive Onboarding Tutorial State
  const [showTutorial, setShowTutorial] = useState<boolean>(false);
  const [showQuickHub, setShowQuickHub] = useState<boolean>(false);

  // Auto trigger visual tour for first timers
  useEffect(() => {
    if (currentUser) {
      const onboardCompleted = localStorage.getItem("journal_onboarded_completed");
      if (!onboardCompleted) {
        const t = setTimeout(() => setShowTutorial(true), 1200);
        return () => clearTimeout(t);
      }
    }
  }, [currentUser]);

  // Sync Global Theme settings directly dynamically
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  // Initial authentication synchronization loader
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        setIsDemo(false);
        try {
          let userDoc;
          try {
            userDoc = await getDoc(doc(db, "users", fbUser.uid));
          } catch (err) {
            handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}`);
          }

          if (userDoc && typeof userDoc.exists === "function" && userDoc.exists()) {
            const data = userDoc.data() as UserPreferences;
            setCurrentUser(data);
            setDarkMode(data.theme === "dark");
          } else {
            // For a new signup (including Google Sign-In), do not auto-create a blank profile.
            // Let them answer the registration wizard questions in AuthScreen to optimize their preferences.
            setCurrentUser(null);
          }
        } catch (err) {
          console.error("Error reading user credentials:", err);
          setCurrentUser(null);
        }
      } else {
        // Not authenticated
        // Fallback checks for existing local storage demo mode
        const cachedDemoUser = localStorage.getItem("demo_trader_prefs");
        if (cachedDemoUser) {
          setCurrentUser(JSON.parse(cachedDemoUser));
          setIsDemo(true);
        } else {
          setCurrentUser(null);
        }
      }
      setAuthChecked(true);
    });

    return () => unsub();
  }, []);

  // Fetch Firestore/Demo Data listener
  useEffect(() => {
    if (!currentUser) {
      setTrades([]);
      setStrategies([]);
      return;
    }

    if (isDemo) {
      // Demo load/save sync flow
      const savedTrades = localStorage.getItem("demo_trades_cache");
      const savedStrats = localStorage.getItem("demo_strategies_cache");

      if (savedTrades && savedStrats) {
        setTrades(JSON.parse(savedTrades));
        setStrategies(JSON.parse(savedStrats));
      } else {
        setTrades(PRESET_TRADES);
        setStrategies(PRESET_STRATEGIES);
        localStorage.setItem("demo_trades_cache", JSON.stringify(PRESET_TRADES));
        localStorage.setItem("demo_strategies_cache", JSON.stringify(PRESET_STRATEGIES));
      }
    } else {
      // Online Real-time Firestore sync binds
      const tradesQuery = query(collection(db, "trades"), where("userId", "==", currentUser.uid));
      const unsubTrades = onSnapshot(tradesQuery, (snap) => {
        const list: Trade[] = [];
        snap.forEach(doc => {
          list.push({ id: doc.id, ...doc.data() } as Trade);
        });
        setTrades(list);
      }, (err) => {
        handleFirestoreError(err, OperationType.GET, "trades");
      });

      const stratsQuery = query(collection(db, "strategies"), where("userId", "==", currentUser.uid));
      const unsubStrats = onSnapshot(stratsQuery, (snap) => {
        const list: Strategy[] = [];
        snap.forEach(doc => {
          list.push({ id: doc.id, ...doc.data() } as Strategy);
        });
        setStrategies(list);
      }, (err) => {
        handleFirestoreError(err, OperationType.GET, "strategies");
      });

      return () => {
        unsubTrades();
        unsubStrats();
      };
    }
  }, [currentUser, isDemo]);

  const handleDemoLogin = () => {
    const demoProfile: UserPreferences = {
      uid: "demo",
      email: "demo@tradecraft.ai",
      displayName: "Institutional Demo Trader",
      traderType: "swing",
      capital: 100000,
      theme: "light",
      createdAt: new Date().toISOString()
    };
    localStorage.setItem("demo_trader_prefs", JSON.stringify(demoProfile));
    localStorage.removeItem("demo_trades_cache");
    localStorage.removeItem("demo_strategies_cache");
    setCurrentUser(demoProfile);
    setIsDemo(true);
    setDarkMode(false);
  };

  const handleAuthSuccess = (user: UserPreferences) => {
    setCurrentUser(user);
    setIsDemo(false);
    setDarkMode(user.theme === "dark");
  };

  const handleSignOut = async () => {
    if (isDemo) {
      localStorage.removeItem("demo_trader_prefs");
      localStorage.removeItem("demo_trades_cache");
      localStorage.removeItem("demo_strategies_cache");
      setCurrentUser(null);
      setIsDemo(false);
    } else {
      await signOut(auth);
      setCurrentUser(null);
    }
    setActiveTab("dashboard");
  };

  // State mutation actions
  const handleAddTrade = async (newTrade: Omit<Trade, "id" | "userId">) => {
    if (!currentUser) return;

    const payload = {
      userId: currentUser.uid,
      ...newTrade
    };

    if (isDemo) {
      const demoId = "trade-" + Math.random().toString(36).substr(2, 9);
      const updatedList: Trade[] = [...trades, { id: demoId, ...payload } as Trade];
      setTrades(updatedList);
      localStorage.setItem("demo_trades_cache", JSON.stringify(updatedList));
    } else {
      try {
        await addDoc(collection(db, "trades"), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, "trades");
      }
    }
  };

  const handleCloseTrade = async (
    tradeId: string, 
    exitPrice: number, 
    exitDate: string, 
    exitEmotion: Emotion
  ) => {
    if (!currentUser) return;

    // Find original trade details to calculate ROI and PnL
    const trade = trades.find(t => t.id === tradeId);
    if (!trade) return;

    const pnl = trade.type === "LONG"
      ? (exitPrice - trade.entryPrice) * trade.quantity
      : (trade.entryPrice - exitPrice) * trade.quantity;

    const roi = (pnl / trade.capitalDeployed) * 100;

    const updates = {
      exitPrice,
      exitDate,
      exitEmotion,
      status: "closed" as const,
      pnl,
      roi
    };

    if (isDemo) {
      const updatedList = trades.map(t => t.id === tradeId ? { ...t, ...updates } : t);
      setTrades(updatedList);
      localStorage.setItem("demo_trades_cache", JSON.stringify(updatedList));
    } else {
      try {
        await updateDoc(doc(db, "trades", tradeId), updates);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `trades/${tradeId}`);
      }
    }
  };

  const handleUpdateTrade = async (tradeId: string, updates: Partial<Trade>) => {
    if (isDemo) {
      const updatedList = trades.map(t => t.id === tradeId ? { ...t, ...updates } : t);
      setTrades(updatedList);
      localStorage.setItem("demo_trades_cache", JSON.stringify(updatedList));
    } else {
      try {
        await updateDoc(doc(db, "trades", tradeId), updates);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `trades/${tradeId}`);
      }
    }
  };

  const handleDeleteTrade = async (tradeId: string) => {
    if (isDemo) {
      const updatedList = trades.filter(t => t.id !== tradeId);
      setTrades(updatedList);
      localStorage.setItem("demo_trades_cache", JSON.stringify(updatedList));
    } else {
      try {
        await deleteDoc(doc(db, "trades", tradeId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `trades/${tradeId}`);
      }
    }
  };

  const handleUpdatePreferences = async (pref: Partial<UserPreferences>) => {
    if (!currentUser) return;
    const updated = { ...currentUser, ...pref, theme: darkMode ? ("dark" as const) : ("light" as const) };
    
    if (isDemo) {
      setCurrentUser(updated);
      localStorage.setItem("demo_trader_prefs", JSON.stringify(updated));
    } else {
      try {
        await updateDoc(doc(db, "users", currentUser.uid), pref);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}`);
      }
      setCurrentUser(updated);
    }
  };

  const handleAddStrategy = async (name: string, description: string) => {
    if (!currentUser) return;

    const payload = {
      userId: currentUser.uid,
      name,
      description,
      createdAt: new Date().toISOString()
    };

    if (isDemo) {
      const demoId = "strat-" + Math.random().toString(36).substr(2, 9);
      const updatedList: Strategy[] = [...strategies, { id: demoId, ...payload } as Strategy];
      setStrategies(updatedList);
      localStorage.setItem("demo_strategies_cache", JSON.stringify(updatedList));
    } else {
      try {
        await addDoc(collection(db, "strategies"), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, "strategies");
      }
    }
  };

  const handleDeleteStrategy = async (stratId: string) => {
    if (isDemo) {
      const updatedList = strategies.filter(s => s.id !== stratId);
      setStrategies(updatedList);
      localStorage.setItem("demo_strategies_cache", JSON.stringify(updatedList));
    } else {
      try {
        await deleteDoc(doc(db, "strategies", stratId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `strategies/${stratId}`);
      }
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center gap-3">
        <LoaderSpinner />
        <span className="text-xs text-slate-500 font-bold uppercase tracking-wider animate-pulse">Syncing Cloud Database Secure Gateways...</span>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <AuthScreen 
        onAuthSuccess={handleAuthSuccess} 

      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/70 to-indigo-100 dark:from-slate-950 dark:via-indigo-950/20 dark:to-slate-900 text-slate-800 transition-colors duration-300">
      
      <Header 
        user={currentUser} 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        darkMode={darkMode} 
        setDarkMode={setDarkMode} 
        onSignOut={handleSignOut} 
        onTriggerQuickHub={() => setShowQuickHub(true)}
      />

      <main className="pb-12 max-w-full">
        {activeTab === "dashboard" && (
          <Dashboard 
            user={currentUser} 
            trades={trades} 
            strategies={strategies} 
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === "active" && (
          <ActivePositions 
            userId={currentUser.uid}
            isDemo={isDemo}
            trades={trades}
            strategies={strategies}
            onAddTrade={handleAddTrade}
            onCloseTrade={handleCloseTrade}
            onDeleteTrade={handleDeleteTrade}
            onTriggerQuickHub={() => setShowQuickHub(true)}
          />
        )}

        {activeTab === "closed" && (
          <ClosedPositions 
            user={currentUser}
            trades={trades}
            strategies={strategies}
            onDeleteTrade={handleDeleteTrade}
          />
        )}

        {activeTab === "profile" && (
          <UserProfile 
            user={currentUser}
            trades={trades}
            strategies={strategies}
            onUpdatePreferences={handleUpdatePreferences}
            onAddStrategy={handleAddStrategy}
            onDeleteStrategy={handleDeleteStrategy}
          />
        )}

        {activeTab === "reports" && (
          <AdvancedReports
            user={currentUser}
            trades={trades}
            strategies={strategies}
            onTriggerTutorial={() => setShowTutorial(true)}
          />
        )}
      </main>

      {/* Persistent Premium Bottom Navigation Bar for Mobile viewports (responsive to light/dark themes) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/85 dark:bg-[#0c0d10]/95 backdrop-blur-xl border-t border-slate-200/80 dark:border-slate-800/60 py-2 pb-4 flex justify-around items-center shadow-lg dark:shadow-2xl transition-colors duration-300">
        <button
          onClick={() => setActiveTab("dashboard")}
          className={`flex flex-col items-center gap-1 transition-all duration-200 ${
            activeTab === "dashboard" 
              ? "text-indigo-600 dark:text-amber-500 font-bold scale-105" 
              : "text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-slate-200"
          }`}
        >
          <Home className="h-5 w-5" />
          <span className="text-[10px] tracking-wide font-medium">Home</span>
        </button>

        <button
          onClick={() => setActiveTab("closed")}
          className={`flex flex-col items-center gap-1 transition-all duration-200 ${
            activeTab === "closed" 
              ? "text-indigo-600 dark:text-amber-500 font-bold scale-105" 
              : "text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-slate-200"
          }`}
        >
          <CalendarDays className="h-5 w-5" />
          <span className="text-[10px] tracking-wide font-medium">Analytics</span>
        </button>

        <button
          onClick={() => setActiveTab("active")}
          className={`flex flex-col items-center gap-1 transition-all duration-200 ${
            activeTab === "active" 
              ? "text-indigo-600 dark:text-amber-500 font-bold scale-105" 
              : "text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-slate-200"
          }`}
          title="Create or Manage Trade Logs"
        >
          <Plus className="h-5 w-5" />
          <span className="text-[10px] tracking-wide font-medium">Trade Log</span>
        </button>

        <button
          onClick={() => setActiveTab("reports")}
          className={`flex flex-col items-center gap-1 transition-all duration-200 ${
            activeTab === "reports" 
              ? "text-indigo-600 dark:text-amber-500 font-bold scale-105" 
              : "text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-slate-200"
          }`}
        >
          <Clock className="h-5 w-5" />
          <span className="text-[10px] tracking-wide font-medium">AI Reports</span>
        </button>

        <button
          onClick={() => setActiveTab("profile")}
          className={`flex flex-col items-center gap-1 transition-all duration-200 ${
            activeTab === "profile" 
              ? "text-indigo-600 dark:text-amber-500 font-bold scale-105" 
              : "text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-slate-200"
          }`}
        >
          <User className="h-5 w-5" />
          <span className="text-[10px] tracking-wide font-medium">Profile</span>
        </button>
      </div>

      <OnboardingTutorial
        isOpen={showTutorial}
        onClose={() => setShowTutorial(false)}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        traderType={currentUser.traderType}
        capital={currentUser.capital}
      />

      <QuickTradeHubModal
        isOpen={showQuickHub}
        onClose={() => setShowQuickHub(false)}
        trades={trades}
        strategies={strategies}
        onAddTrade={handleAddTrade}
        onCloseTrade={handleCloseTrade}
        onUpdateTrade={handleUpdateTrade}
        user={currentUser}
      />

    </div>
  );
}

// Compact customized loader
function LoaderSpinner() {
  return (
    <div className="relative flex items-center justify-center h-12 w-12">
      <div className="absolute h-10 w-10 rounded-full border-4 border-emerald-200 animate-ping"></div>
      <div className="h-10 w-10 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin"></div>
    </div>
  );
}
