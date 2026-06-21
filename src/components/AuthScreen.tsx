import { useState, useEffect, useRef } from "react";
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider 
} from "firebase/auth";
import { doc, setDoc, collection, addDoc, getDoc } from "firebase/firestore";
import { auth, db, handleFirestoreError, OperationType } from "../firebase";
import { TraderType, UserPreferences } from "../types";
import { 
  Activity, 
  ShieldAlert, 
  Sparkles, 
  LogIn, 
  TrendingUp, 
  Cpu, 
  Landmark,
  User,
  Mail,
  Phone,
  Lock,
  ChevronRight,
  ChevronLeft,
  Check,
  CheckCircle2,
  HelpCircle,
  Award,
  Target,
  Terminal,
  ShieldCheck,
  Workflow
} from "lucide-react";

interface AuthScreenProps {
  onAuthSuccess: (user: UserPreferences) => void;
  onDemoLogin?: () => void;
}

export default function AuthScreen({ onAuthSuccess, onDemoLogin }: AuthScreenProps) {
  const [isRegistering, setIsRegistering] = useState<boolean>(true);
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  // --- Registration Wizard / Onboarding Questionnaire State ---
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [createdUserProfile, setCreatedUserProfile] = useState<UserPreferences | null>(null);

  // Part A: Account Creation Fields
  const [fullName, setFullName] = useState<string>("");
  const [mobileNumber, setMobileNumber] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [username, setUsername] = useState<string>("");

  // Part B: Trading Profile Fields
  const [tradingYears, setTradingYears] = useState<string>("");
  const [selectedMarkets, setSelectedMarkets] = useState<string[]>([]);
  const [otherMarketText, setOtherMarketText] = useState<string>("");
  const [selectedTradingStyles, setSelectedTradingStyles] = useState<string[]>([]);
  const [avgTradesPerMonth, setAvgTradesPerMonth] = useState<string>("");
  const [selectedBrokers, setSelectedBrokers] = useState<string[]>([]);
  const [otherBrokerText, setOtherBrokerText] = useState<string>("");
  const [primaryCharting, setPrimaryCharting] = useState<string>("");
  const [otherChartingText, setOtherChartingText] = useState<string>("");

  // Part C: Goals & Challenges Fields
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]); // max 3
  const [biggestFrustration, setBiggestFrustration] = useState<string>("");
  const [otherFrustrationText, setOtherFrustrationText] = useState<string>("");

  // Part D: Risk Snapshot Fields (Optional)
  const [riskPerTrade, setRiskPerTrade] = useState<string>("");
  const [capitalRange, setCapitalRange] = useState<string>("");

  // Part E: Setups & Strategy Tracking Fields
  const [selectedSetups, setSelectedSetups] = useState<string[]>([]);
  const [customSetupsText, setCustomSetupsText] = useState<string>("");

  // Part F: App & AI Preferences Fields
  const [preferredDevice, setPreferredDevice] = useState<string>("");
  const [aiInterest, setAiInterest] = useState<string>("");
  const [specificMetrics, setSpecificMetrics] = useState<string>("");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Automatically suggest username when Full Name is typed
  useEffect(() => {
    if (fullName) {
      const suggested = fullName.toLowerCase().replace(/[^a-z0-0]/g, "").substring(0, 15);
      const randomSuffix = Math.floor(100 + Math.random() * 900);
      setUsername(suggested + randomSuffix);
    }
  }, [fullName]);

  // Check if there is an active Firebase Auth user without a completed profile on mount/load
  useEffect(() => {
    const checkOnboardingState = async () => {
      const fbUser = auth.currentUser;
      if (fbUser) {
        setLoading(true);
        try {
          const userDoc = await getDoc(doc(db, "users", fbUser.uid));
          if (!userDoc.exists()) {
            // Google authenticated but not onboarded yet
            setFullName(fbUser.displayName || "");
            setEmail(fbUser.email || "");
            setIsRegistering(true);
            setCurrentStep(2); // Start at Step 2 to skip credential fields (email/password)
          } else {
            // Already onboarded, trigger completion callback
            onAuthSuccess(userDoc.data() as UserPreferences);
          }
        } catch (err) {
          console.error("Onboarding verification check failed:", err);
        } finally {
          setLoading(false);
        }
      }
    };

    checkOnboardingState();
  }, [onAuthSuccess]);

  // 3D Canvas financial particle background
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      color: string;
      isCandle: boolean;
      highY: number;
      lowY: number;
    }

    const particles: Particle[] = [];
    const maxParticles = 55;

    for (let i = 0; i < maxParticles; i++) {
      const isCandle = Math.random() > 0.6;
      const size = isCandle ? Math.random() * 8 + 6 : Math.random() * 3 + 1;
      const isGreen = Math.random() > 0.45;
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        size,
        color: isGreen ? "rgba(16, 185, 129, 0.35)" : "rgba(239, 68, 68, 0.35)",
        isCandle,
        highY: Math.random() * 12 + 8,
        lowY: Math.random() * 12 + 8,
      });
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Subtle dynamic background grid
      ctx.strokeStyle = "rgba(100, 116, 139, 0.04)";
      ctx.lineWidth = 1;
      const gridSize = 70;
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        if (p.isCandle) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - p.highY);
          ctx.lineTo(p.x, p.y + p.lowY);
          ctx.stroke();

          ctx.fillStyle = p.color;
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        } else {
          ctx.fillStyle = "rgba(148, 163, 184, 0.2)";
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
          if (dist < 120) {
            ctx.strokeStyle = `rgba(148, 163, 184, ${0.12 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        }
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // Standard Login action
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (!email || !password) {
      setError("Please fill in both email and password fields.");
      setLoading(false);
      return;
    }

    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      const user = credential.user;

      const existingProfile: UserPreferences = {
        uid: user.uid,
        email: user.email || email,
        displayName: user.displayName || email.split("@")[0],
        traderType: "swing",
        capital: 50000,
        theme: "light",
        createdAt: new Date().toISOString()
      };
      onAuthSuccess(existingProfile);
    } catch (err: any) {
      console.error(err);
      let errMsg = "An error occurred during authentication.";
      if (err.code === "auth/invalid-credential") {
        errMsg = "Incorrect email address or password.";
      } else if (err.message) {
        errMsg = err.message;
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  // Google Sign In Authentication Action
  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      let userDoc;
      try {
        userDoc = await getDoc(doc(db, "users", user.uid));
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      }

      if (userDoc && userDoc.exists()) {
        const data = userDoc.data() as UserPreferences;
        onAuthSuccess(data);
      } else {
        // Pre-fill fields from Google and route to Step 2 of Onboarding
        setFullName(user.displayName || "Google Trader");
        setEmail(user.email || "");
        setIsRegistering(true);
        setCurrentStep(2); // Start at Step 2 to skip credential fields (email/password)
      }
    } catch (err: any) {
      console.error(err);
      if (err.code !== "auth/popup-closed-by-user") {
        setError(err.message || "Failed to sign in with Google.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Move forward in registration wizard steps
  const nextStep = () => {
    setError(null);
    if (currentStep === 1) {
      if (!fullName || !email || !password || !confirmPassword || !mobileNumber) {
        setError("Please fill in all account fields to proceed.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      if (password.length < 6) {
        setError("Password should be at least 6 characters.");
        return;
      }
    } else if (currentStep === 2) {
      if (!tradingYears) {
        setError("Please select how many years you've traded.");
        return;
      }
      if (selectedMarkets.length === 0) {
        setError("Please select at least one core Indian market.");
        return;
      }
      if (selectedTradingStyles.length === 0) {
        setError("Please select at least one trading style.");
        return;
      }
      if (!avgTradesPerMonth) {
        setError("Please select your monthly trade volume.");
        return;
      }
      if (selectedBrokers.length === 0) {
        setError("Please select at least one broker.");
        return;
      }
      if (!primaryCharting) {
        setError("Please select your charting software.");
        return;
      }
    } else if (currentStep === 3) {
      if (selectedGoals.length === 0) {
        setError("Please select at least one journaling goal.");
        return;
      }
      if (selectedGoals.length > 3) {
        setError("Please select a maximum of 3 goals.");
        return;
      }
      if (!biggestFrustration) {
        setError("Please select your biggest journaling frustration.");
        return;
      }
    }

    setCurrentStep((prev) => prev + 1);
  };

  const prevStep = () => {
    setError(null);
    setCurrentStep((prev) => Math.max(1, prev - 1));
  };

  // Complete Registration Wizard Form Submission
  const handleWizardSubmit = async () => {
    setError(null);
    setLoading(true);

    try {
      // 1. Create or Get User Account in Firebase Auth
      let user = auth.currentUser;
      if (!user) {
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        user = credential.user;
      }

      // 2. Parse Capital Range selection to actual numeric fallbacks
      let numericCapital = 50000;
      if (capitalRange === "<₹1 Lakh") numericCapital = 75000;
      else if (capitalRange === "₹1-5 Lakhs") numericCapital = 300000;
      else if (capitalRange === "₹5-15 Lakhs") numericCapital = 1000000;
      else if (capitalRange === "₹15-50 Lakhs") numericCapital = 3000000;
      else if (capitalRange === "₹50 Lakhs+") numericCapital = 7500000;

      // 3. Prep Custom Structured Preferences Profile Data
      const mappedTraderTypes = selectedTradingStyles.map(style => {
        if (style.includes("Scalping") || style.includes("Intraday")) return "intraday";
        if (style.includes("Options") || style.includes("F&O")) return "fno";
        if (style.includes("Investing")) return "investor";
        return "swing";
      }) as TraderType[];

      const finalProfile: UserPreferences & { onboardingAnswers: any } = {
        uid: user.uid,
        email: user.email || email,
        displayName: fullName,
        traderType: mappedTraderTypes[0] || "swing",
        traderTypes: mappedTraderTypes.length > 0 ? mappedTraderTypes : ["swing"],
        capital: numericCapital,
        theme: "light",
        createdAt: new Date().toISOString(),
        onboardingAnswers: {
          mobileNumber,
          username,
          tradingYears,
          primaryMarkets: selectedMarkets.filter(m => m !== "Others").concat(otherMarketText ? [otherMarketText] : []),
          tradingStyle: selectedTradingStyles.join(", "),
          avgTradesPerMonth,
          brokers: selectedBrokers.filter(b => b !== "Others").concat(otherBrokerText ? [otherBrokerText] : []),
          chartingPlatform: primaryCharting === "Others" ? otherChartingText : primaryCharting,
          goals: selectedGoals,
          biggestFrustration: biggestFrustration === "Others" ? otherFrustrationText : biggestFrustration,
          riskPerTrade: riskPerTrade || "Not Specified",
          capitalRange: capitalRange || "Prefer not to say",
          preferredDevice: preferredDevice || "Web",
          aiInterest: aiInterest || "Extremely Interested",
          specificRequestedFields: specificMetrics,
          onboardedTimestamp: new Date().toISOString()
        }
      };

      // 4. Save custom preferences profile document to Firebase Firestore users collection
      try {
        await setDoc(doc(db, "users", user.uid), finalProfile);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      }

      // 5. Register Selected Setups & Strategies in "strategies" Firestore collection
      const setupsToImport = [...selectedSetups];
      if (customSetupsText) {
        const customSetups = customSetupsText.split(/,|\n/).map(s => s.trim()).filter(Boolean);
        setupsToImport.push(...customSetups);
      }

      const strategyPromises = setupsToImport.map(setup => {
        return (async () => {
          try {
            return await addDoc(collection(db, "strategies"), {
              userId: user.uid,
              name: setup,
              description: `Custom setup imported from registration onboarding.`,
              createdAt: new Date().toISOString()
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, "strategies");
          }
        })();
      });
      await Promise.all(strategyPromises);

      // 6. Transition to success state
      setCreatedUserProfile(finalProfile);
      setIsSuccess(true);
    } catch (err: any) {
      console.error("Error finalizing wizard registration:", err);
      let errMsg = "Failed to finalize registration. Please check credentials or network.";
      if (err.code === "auth/email-already-in-use") {
        errMsg = "This email address is already registered.";
      } else if (err.code === "auth/invalid-email") {
        errMsg = "Please provide an email with standard format.";
      } else if (err.message) {
        errMsg = err.message;
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  // Multi-select helpers
  const toggleMarket = (market: string) => {
    setSelectedMarkets((prev) => 
      prev.includes(market) ? prev.filter((m) => m !== market) : [...prev, market]
    );
  };

  const toggleBroker = (broker: string) => {
    setSelectedBrokers((prev) => 
      prev.includes(broker) ? prev.filter((b) => b !== broker) : [...prev, broker]
    );
  };

  const toggleGoal = (goal: string) => {
    setSelectedGoals((prev) => {
      if (prev.includes(goal)) {
        return prev.filter((g) => g !== goal);
      }
      if (prev.length >= 3) return prev; // max 3
      return [...prev, goal];
    });
  };

  const toggleSetup = (setup: string) => {
    setSelectedSetups((prev) => 
      prev.includes(setup) ? prev.filter((s) => s !== setup) : [...prev, setup]
    );
  };

  return (
    <div className="relative min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 overflow-hidden font-sans">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />

      <div className={`relative z-10 w-full ${isRegistering && !isSuccess ? "max-w-2xl" : "max-w-md"} bg-white/70 dark:bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden transition-all duration-300`}>
        
        {/* Sleek top brand accent header */}
        <div className="bg-gradient-to-r from-emerald-500 via-teal-600 to-indigo-700 p-6 text-white text-center">
          <div className="inline-flex items-center justify-center p-2.5 bg-white/10 rounded-2xl mb-3">
            <TrendingUp className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-xl font-extrabold tracking-tight">TRADECRAFT AI</h1>
          <p className="text-emerald-100 text-[11px] mt-1">
            Indian Equity & F&O Institutional Trading Journal
          </p>
        </div>

        {/* Form Selector Tabs (Only show if not in custom Success screen) */}
        {!isSuccess && (
          <div className="flex gap-4 p-1 bg-slate-100 dark:bg-slate-950/60 rounded-xl m-6 mb-0">
            <button
              onClick={() => {
                setIsRegistering(true);
                setError(null);
                setCurrentStep(1);
              }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                isRegistering 
                  ? "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 shadow" 
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Sign Up Wizard
            </button>
            <button
              onClick={() => {
                setIsRegistering(false);
                setError(null);
              }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                !isRegistering 
                  ? "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 shadow" 
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Classic Log In
            </button>
          </div>
        )}

        <div className="p-6 md:p-8">
          {error && (
            <div className="mb-5 bg-red-50 dark:bg-red-950/30 border-l-4 border-red-500 p-3 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-start gap-2 animate-fade-in">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* SUCCESS SCREEN */}
          {isSuccess && createdUserProfile && (
            <div className="text-center space-y-6 animate-fade-in py-4">
              <div className="inline-flex items-center justify-center p-4 bg-emerald-100 dark:bg-emerald-950/30 rounded-full text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-12 w-12" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Account Active & Customized!</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                  Welcome to the arena, <span className="font-bold text-slate-900 dark:text-white">{createdUserProfile.displayName}</span> (Suggested Username: <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded text-xs">@{username}</span>).
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Your customized system profile is successfully synced with the direct Cloud Firestore database.
                </p>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950/50 rounded-2xl text-left border border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
                <div className="font-semibold text-slate-700 dark:text-slate-350 flex items-center gap-1">
                  <Award className="h-4 w-4 text-emerald-505" /> Onboarding Parameters Logged:
                </div>
                <div className="grid grid-cols-2 gap-2 text-slate-500 dark:text-slate-400 text-[11px] pt-1 border-t border-slate-100 dark:border-slate-800/80">
                  <div>• Markets: <span className="font-semibold text-slate-700 dark:text-slate-300">{selectedMarkets.join(", ")}</span></div>
                  <div>• Spec. Styles: <span className="font-semibold text-slate-700 dark:text-slate-300 capitalize">{selectedTradingStyles.join(", ")}</span></div>
                  <div>• Charting: <span className="font-semibold text-slate-700 dark:text-slate-300">{primaryCharting}</span></div>
                  <div>• Monthly trades: <span className="font-semibold text-slate-700 dark:text-slate-300">{avgTradesPerMonth}</span></div>
                  <div>• Capital limit: <span className="font-semibold text-slate-700 dark:text-slate-300">{capitalRange}</span></div>
                  <div>• AI Engine: <span className="font-semibold text-slate-700 dark:text-slate-300">Active (Psychology analyzer)</span></div>
                </div>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 text-center italic mt-2">
                  * Note: All configurations, setup templates, and profile fields can be modified securely anytime inside Profile → Strategy Settings.
                </p>
              </div>

              <button
                onClick={() => onAuthSuccess(createdUserProfile)}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl text-xs transition duration-200 flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
              >
                Start Journaling
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* WIZARD REGISTRATION FLOW */}
          {isRegistering && !isSuccess && (
            <div className="space-y-6">
              
              {/* Stepper indicator bar */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                    Step {currentStep} of 5
                  </span>
                  <span className="font-medium">
                    {currentStep === 1 && "Account Creation"}
                    {currentStep === 2 && "Trading Profile"}
                    {currentStep === 3 && "Goals & Challenges"}
                    {currentStep === 4 && "Setups & Strategy Tracking"}
                    {currentStep === 5 && "Preferences & AI Settings"}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    style={{ width: `${(currentStep / 5) * 100}%` }}
                    className="h-full bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-600 transition-all duration-300"
                  />
                </div>
              </div>

              {/* STEP 1: Part A (Account Credentials) */}
              {currentStep === 1 && (
                <div className="space-y-4 animate-fade-in text-xs">
                  <p className="text-[11px] text-slate-400 leading-relaxed mb-1">
                    Get started with TradeCraft AI. Introduce yourself to bootstrap your institutional journal.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">Full Name</label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. Ramesh Kumar"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="w-full text-xs pl-9 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/80 focus:ring-1 focus:ring-emerald-400 focus:outline-none dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">Username (Auto-suggested)</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono">@</span>
                        <input
                          type="text"
                          required
                          placeholder="ramesh_trader"
                          value={username}
                          onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s+/g, ""))}
                          className="w-full text-xs pl-7 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/80 focus:ring-1 focus:ring-emerald-400 focus:outline-none dark:text-white font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">Email Address</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="email"
                          required
                          placeholder="email@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full text-xs pl-9 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/80 focus:ring-1 focus:ring-emerald-400 focus:outline-none dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">Mobile Number (For OTP Verification)</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <span className="absolute left-8 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-semibold">+91</span>
                        <input
                          type="tel"
                          required
                          maxLength={10}
                          placeholder="9876543210"
                          value={mobileNumber}
                          onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, ""))}
                          className="w-full text-xs pl-15 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/80 focus:ring-1 focus:ring-emerald-400 focus:outline-none dark:text-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="password"
                          required
                          placeholder="Min 6 characters"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full text-xs pl-9 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/80 focus:ring-1 focus:ring-emerald-400 focus:outline-none dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">Confirm Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="password"
                          required
                          placeholder="Repeat password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="w-full text-xs pl-9 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/80 focus:ring-1 focus:ring-emerald-400 focus:outline-none dark:text-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Part B (Trading Profile) */}
              {currentStep === 2 && (
                <div className="space-y-4 animate-fade-in text-xs">
                  <p className="text-[11px] text-slate-400 leading-relaxed mb-1">
                    Tell us about your current trading style, platforms, and segment access.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5 justify-between flex flex-col">
                      <div>
                        <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block flex items-center gap-1">
                          <Activity className="h-3.5 w-3.5 text-teal-500" />
                          A. Experience in Markets
                        </label>
                        <select
                          value={tradingYears}
                          onChange={(e) => setTradingYears(e.target.value)}
                          className="w-full p-2.5 bg-white/70 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none dark:text-white"
                        >
                          <option value="">-- Choose Experience --</option>
                          <option value="<1 year">Beginner (less than 1 year)</option>
                          <option value="1-3 years">Intermediate (1 to 3 years)</option>
                          <option value="3-5 years">Advanced (3 to 5 years)</option>
                          <option value="5+ years">Veteran (5+ years of active experience)</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5 col-span-1 md:col-span-2">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block flex items-center gap-1">
                        <Cpu className="h-3.5 w-3.5 text-teal-500" />
                        B. Trading Specialization Styles (Select all that apply)
                      </label>
                      
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        {[
                          { val: "Scalping & Intraday", key: "intraday", desc: "Day trade same-day action" },
                          { val: "Swing Trading", key: "swing", desc: "Captures momentum daily/weeks" },
                          { val: "Leveraged Options & F&O", key: "fno", desc: "Derivatives options & futures" },
                          { val: "Long-term Investing", key: "investor", desc: "Generates wealth over years" }
                        ].map((item) => {
                          const isSel = selectedTradingStyles.includes(item.val);
                          return (
                            <button
                              key={item.val}
                              type="button"
                              onClick={() => {
                                setSelectedTradingStyles(prev => 
                                  prev.includes(item.val) 
                                    ? prev.filter(s => s !== item.val) 
                                    : [...prev, item.val]
                                );
                              }}
                              className={`px-3 py-2 rounded-xl text-left border transition-all duration-150 ${
                                isSel
                                  ? "bg-indigo-550/10 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 border-indigo-400 shadow-sm font-bold"
                                  : "bg-white dark:bg-slate-950/40 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-50"
                              }`}
                            >
                              <div className="flex items-center gap-1.5 justify-between text-[11px]">
                                <span>{item.val}</span>
                                <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center text-[8px] shrink-0 ${
                                  isSel ? "bg-indigo-500 border-indigo-500 text-white" : "border-slate-300"
                                }`}>
                                  {isSel ? "✓" : ""}
                                </span>
                              </div>
                              <span className="text-[9px] text-slate-450 block font-normal leading-none mt-0.5">{item.desc}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                      C. Which Indian market segments do you trade? (Multi-select)
                    </label>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {[
                        "Indian Equities – Delivery (NSE/BSE)",
                        "Indian Equities – Intraday",
                        "F&O / Options (Nifty, BankNifty & Stock options)",
                        "MTF / Margin Trading Facility",
                        "Others"
                      ].map((market) => {
                        const active = selectedMarkets.includes(market);
                        return (
                          <button
                            key={market}
                            type="button"
                            onClick={() => toggleMarket(market)}
                            className={`px-3 py-2 rounded-xl text-[11px] font-semibold tracking-wide border transition-all duration-150 ${
                              active
                                ? "bg-emerald-550/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-400 shadow-sm"
                                : "bg-white dark:bg-slate-950/40 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-55"
                            }`}
                          >
                            {market}
                          </button>
                        );
                      })}
                    </div>
                    {selectedMarkets.includes("Others") && (
                      <input
                        type="text"
                        placeholder="Please specify market segment..."
                        value={otherMarketText}
                        onChange={(e) => setOtherMarketText(e.target.value)}
                        className="w-full mt-2 p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950 dark:text-white"
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                        D. Average trades per month
                      </label>
                      <select
                        value={avgTradesPerMonth}
                        onChange={(e) => setAvgTradesPerMonth(e.target.value)}
                        className="w-full p-2.5 bg-white/70 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none dark:text-white"
                      >
                        <option value="">-- Choose Volume --</option>
                        <option value="<10 trades">Light (&lt; 10 trades per month)</option>
                        <option value="10-30 trades">Medium (10 to 30 trades per month)</option>
                        <option value="31-60 trades">Active (31 to 60 trades per month)</option>
                        <option value="60+ trades">Professional High Frequency (&gt; 60 trades)</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                        E. Charting platform
                      </label>
                      <select
                        value={primaryCharting}
                        onChange={(e) => setPrimaryCharting(e.target.value)}
                        className="w-full p-2.5 bg-white/70 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none dark:text-white"
                      >
                        <option value="">-- Select Platform --</option>
                        <option value="TradingView">TradingView (Web / Desktop app)</option>
                        <option value="ChartIQ">ChartIQ Terminal</option>
                        <option value="GoCharting">GoCharting platform</option>
                        <option value="Broker Terminal">Broker Direct terminal (Kite / Groww)</option>
                        <option value="Others">Others</option>
                      </select>
                    </div>
                  </div>

                  {primaryCharting === "Others" && (
                    <input
                      type="text"
                      placeholder="Please name your charting terminal..."
                      value={otherChartingText}
                      onChange={(e) => setOtherChartingText(e.target.value)}
                      className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950 dark:text-white"
                    />
                  )}

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                      F. Which broker(s) do you use? (Multi-select)
                    </label>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {["Zerodha", "Groww", "Angel One", "Upstox", "Dhan", "Fyers", "Others"].map((broker) => {
                        const active = selectedBrokers.includes(broker);
                        return (
                          <button
                            key={broker}
                            type="button"
                            onClick={() => toggleBroker(broker)}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-semibold border transition-all duration-150 ${
                              active
                                ? "bg-emerald-550/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-400 shadow-sm"
                                : "bg-white dark:bg-slate-950/40 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-10"
                            }`}
                          >
                            {broker}
                          </button>
                        );
                      })}
                    </div>
                    {selectedBrokers.includes("Others") && (
                      <input
                        type="text"
                        placeholder="Please list brokers (comma-separated)..."
                        value={otherBrokerText}
                        onChange={(e) => setOtherBrokerText(e.target.value)}
                        className="w-full mt-2 p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950 dark:text-white"
                      />
                    )}
                  </div>
                </div>
              )}

              {/* STEP 3: Part C (Goals & Challenges) & Part D (Risk Snapshot Optional) */}
              {currentStep === 3 && (
                <div className="space-y-4 animate-fade-in text-xs">
                  <p className="text-[11px] text-slate-400 leading-relaxed mb-1">
                    Aligning goals, risk profiles, and historical journaling roadblocks.
                  </p>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block flex justify-between">
                      <span>A. What are your Top 3 goals from this journal?</span>
                      <span className="text-[10px] text-indigo-500 font-medium">({selectedGoals.length}/3 selected)</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      {[
                        "Improve Win Rate",
                        "Manage Risk Better",
                        "Track Emotional Discipline",
                        "Understand Strategy Performance",
                        "Build Consistent Routine",
                        "Avoid Overtrading"
                      ].map((goal) => {
                        const active = selectedGoals.includes(goal);
                        return (
                          <button
                            key={goal}
                            type="button"
                            onClick={() => toggleGoal(goal)}
                            disabled={!active && selectedGoals.length >= 3}
                            className={`p-2.5 rounded-xl text-left text-[11px] font-semibold border flex items-center justify-between transition-all duration-150 ${
                              active
                                ? "bg-emerald-555/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-400 shadow-sm"
                                : "bg-white dark:bg-slate-950/40 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 disabled:opacity-40"
                            }`}
                          >
                            <span>{goal}</span>
                            {active && <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block flex items-center gap-1">
                      <Target className="h-4 w-4 text-emerald-505" />
                      B. Biggest frustration with journaling right now?
                    </label>
                    <select
                      value={biggestFrustration}
                      onChange={(e) => setBiggestFrustration(e.target.value)}
                      className="w-full p-2.5 bg-white/70 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none dark:text-white"
                    >
                      <option value="">-- Choose roadblock --</option>
                      <option value="Manual entry takes too much effort">Manual entry takes too much effort & time</option>
                      <option value="Lack of real actionable insights">Lack of real actionable feedback / insights</option>
                      <option value="Failed consistency in logging">Hard to stay consistent every single day</option>
                      <option value="Impulsive revenge trading loops">Forgetting parameters or giving in to FOMO</option>
                      <option value="Others">Others</option>
                    </select>

                    {biggestFrustration === "Others" && (
                      <input
                        type="text"
                        placeholder="Please write down your biggest journaling roadblock..."
                        value={otherFrustrationText}
                        onChange={(e) => setOtherFrustrationText(e.target.value)}
                        className="w-full mt-2 p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950 dark:text-white"
                      />
                    )}
                  </div>

                  {/* Part D: Risk Snapshot (Marked as Optional) */}
                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-xs font-bold text-slate-700 dark:text-indigo-400 uppercase tracking-wide">
                        Part D: Risk Profile Snapshot
                      </h4>
                      <span className="text-[10px] text-slate-400 font-semibold">(Optional)</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                          Typical Risk per Trade
                        </label>
                        <select
                          value={riskPerTrade}
                          onChange={(e) => setRiskPerTrade(e.target.value)}
                          className="w-full p-2.5 bg-white/70 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none dark:text-white"
                        >
                          <option value="">-- Select Risk Level --</option>
                          <option value="<0.5% Capital">Conservative (&lt; 0.5% capital per trade)</option>
                          <option value="0.5% - 1% Capital">Standard rule (0.5% to 1% capital)</option>
                          <option value="1% - 2% Capital">Aggressive (1% to 2% capital per trade)</option>
                          <option value="2%+ Capital">Professional High Risk (2%+ capital per trade)</option>
                          <option value="Fixed Amount per Trade">Fixed Amount based (e.g. ₹5,000 / trade)</option>
                          <option value="No Defined Risk Rule">No strict rule / discretionary sizing</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                          Approx. Trading Capital Balance
                        </label>
                        <select
                          value={capitalRange}
                          onChange={(e) => setCapitalRange(e.target.value)}
                          className="w-full p-2.5 bg-white/70 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none dark:text-white"
                        >
                          <option value="">-- Select Capital Range --</option>
                          <option value="<₹1 Lakh">&lt; ₹1 Lakh</option>
                          <option value="₹1-5 Lakhs">₹1 to ₹5 Lakhs</option>
                          <option value="₹5-15 Lakhs">₹5 to ₹15 Lakhs</option>
                          <option value="₹15-50 Lakhs">₹15 to ₹50 Lakhs</option>
                          <option value="₹50 Lakhs+">₹50 Lakhs+</option>
                          <option value="Prefer not to say">Prefer not to say</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: Part E (Setups & Strategy Tracking) */}
              {currentStep === 4 && (
                <div className="space-y-4 animate-fade-in text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">
                        Which setups/strategies do you trade?
                      </h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Choose setups to track. These automatically initialize as Playbook strategies.
                      </p>
                    </div>
                    {/* Visual Skip Control */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSetups([]);
                        setCustomSetupsText("");
                        nextStep();
                      }}
                      className="text-xs text-indigo-610 dark:text-indigo-400 hover:underline font-semibold"
                    >
                      Skip setups
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {[
                      "Darvas Box",
                      "Volatility Contraction Pattern (VCP)",
                      "Breakout & Retest / King Candle",
                      "Cup & Handle / Proper Base Breakouts",
                      "Earnings PEAD / Post-results reaction",
                      "Moving Average Pullbacks / Trend Continuation",
                      "Sectoral/Thematic Breakouts"
                    ].map((setup) => {
                      const active = selectedSetups.includes(setup);
                      return (
                        <button
                          key={setup}
                          type="button"
                          onClick={() => toggleSetup(setup)}
                          className={`px-3 py-2.5 rounded-xl text-[11px] font-semibold border flex items-center gap-1.5 transition-all duration-150 ${
                            active
                              ? "bg-emerald-550/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-400 shadow-sm"
                              : "bg-white dark:bg-slate-950/40 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-10"
                          }`}
                        >
                          {active && <Check className="h-3.5 w-3.5 text-emerald-600" />}
                          {setup}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-1 mt-2">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-450 block">
                      Add your own custom setups (optional for now)
                    </label>
                    <textarea
                      placeholder="e.g., My Flag Pattern, Supply Demand Zones, etc."
                      value={customSetupsText}
                      onChange={(e) => setCustomSetupsText(e.target.value)}
                      rows={3}
                      className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950 focus:ring-1 focus:ring-emerald-400 focus:outline-none dark:text-white"
                    />
                    <p className="text-[10px] text-slate-400">
                      * Protip: Separated by commas or new lines, these will load instantly as custom active playbooks.
                    </p>
                  </div>
                </div>
              )}

              {/* STEP 5: Part F (App & AI Preferences) */}
              {currentStep === 5 && (
                <div className="space-y-4 animate-fade-in text-xs">
                  <p className="text-[11px] text-slate-400 leading-relaxed mb-1">
                    Fine-tune the journal layout and activate custom AI psychological insights.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                        Preferred primary device?
                      </label>
                      <select
                        value={preferredDevice}
                        onChange={(e) => setPreferredDevice(e.target.value)}
                        className="w-full p-2.5 bg-white/70 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none dark:text-white"
                      >
                        <option value="">-- Choose Device --</option>
                        <option value="Mobile App">Mobile App (Optimized touch targets)</option>
                        <option value="Web or Desktop">Web or Desktop (Large widescreen lists)</option>
                        <option value="Both">Both (Cross-device cloud synchronization)</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block flex items-center gap-1">
                        <Cpu className="h-3.5 w-3.5 text-teal-600" />
                        A.I-Powered Assistance Interest
                      </label>
                      <select
                        value={aiInterest}
                        onChange={(e) => setAiInterest(e.target.value)}
                        className="w-full p-2.5 bg-white/70 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none dark:text-white"
                      >
                        <option value="">-- Choose AI tier --</option>
                        <option value="Extremely Interested - Analyze my psychological traps">Extremely Interested - Analyze emotional traps</option>
                        <option value="Moderately Interested - Summarize strategy gaps">Moderately Interested - Summarize strategy gaps</option>
                        <option value="Not Interested - Keep it manual">Not Interested - Standard manual reports</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                      Specific metrics or fields you want from Day 1? (Optional)
                    </label>
                    <textarea
                      placeholder="e.g., VWAP variance, sectoral beta correlation..."
                      value={specificMetrics}
                      onChange={(e) => setSpecificMetrics(e.target.value)}
                      rows={3}
                      className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950 focus:ring-1 focus:ring-emerald-400 focus:outline-none dark:text-white"
                    />
                  </div>

                  <div className="bg-slate-100/50 dark:bg-slate-950/50 p-3 rounded-xl border border-slate-200/50 dark:border-slate-800 flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0" />
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      By proceeding, you register for direct military-grade Firestore cloud database, secured with zero PII exposure or telemetry logs.
                    </p>
                  </div>
                </div>
              )}

              {/* Step Action Buttons (back / next) */}
              <div className="flex gap-3 pt-2">
                {currentStep > (auth.currentUser ? 2 : 1) && (
                  <button
                    type="button"
                    onClick={prevStep}
                    className="flex-1 py-1.5 border border-slate-200 dark:border-slate-800 shrink-0 select-none hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 transition flex items-center justify-center gap-1.5"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Back
                  </button>
                )}

                {currentStep < 5 ? (
                  <button
                    type="button"
                    onClick={nextStep}
                    className="flex-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                  >
                    Next Step
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleWizardSubmit}
                    disabled={loading}
                    className="flex-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-emerald-500/10"
                  >
                    <Workflow className="h-4 w-4" />
                    {loading ? "Registering & Bootstrapping..." : "Finish Registration"}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* CLASSIC LOG IN FORM */}
          {!isRegistering && (
            <form onSubmit={handleLogin} className="space-y-4 animate-fade-in text-xs">
              <p className="text-[11px] text-slate-400 leading-relaxed mb-1 text-center">
                Access your existing TradeCraft AI institutional journal logs securely.
              </p>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-450 block">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="email"
                    required
                    placeholder="user@domain.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full text-xs pl-9 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950 focus:ring-1 focus:ring-emerald-400 focus:outline-none dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-450 block">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="password"
                    required
                    placeholder="Enter account password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full text-xs pl-9 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950 focus:ring-1 focus:ring-emerald-400 focus:outline-none dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-slate-950 hover:bg-slate-800 disabled:bg-slate-400 text-white font-bold py-2.5 rounded-xl text-xs transition duration-200 mt-2 flex items-center justify-center gap-2"
              >
                <LogIn className="h-3.5 w-3.5" />
                {loading ? "Verifying..." : "Access My Journal"}
              </button>
            </form>
          )}

          {/* Social Sign up & Complimentary Demo Mode options (Only if not in custom Success screen) */}
          {!isSuccess && (
            <div className="space-y-4">
              <div className="relative my-6 text-center">
                <hr className="border-slate-200 dark:border-slate-800" />
                <span className="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 px-2.5 bg-slate-50 dark:bg-slate-900 text-[9px] text-slate-400 font-bold tracking-wide">
                  OR CONNECT SECURELY WITH
                </span>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  disabled={loading}
                  onClick={handleGoogleSignIn}
                  className="flex items-center justify-center gap-2 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 transition"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24">
                    <path
                      fill="#EA4335"
                      d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.148-5.137 4.148-3.41 0-6.177-2.766-6.177-6.177 0-3.411 2.767-6.177 6.177-6.177 1.48 0 2.834.524 3.903 1.39l2.952-2.951C18.807 2.115 15.69 1 12.24 1 6.033 1 1 6.033 1 12.24s5.033 11.24 11.24 11.24c5.897 0 10.874-4.103 10.874-11.24 0-.648-.057-1.353-.171-1.954h-10.7z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>

                <button
                  disabled={loading}
                  onClick={onDemoLogin}
                  style={{ display: "none" }}
                  className="flex items-center justify-center gap-2 bg-emerald-50 dark:bg-emerald-950/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 border border-emerald-100 dark:border-emerald-900/40 py-2 rounded-xl text-xs font-semibold text-emerald-700 dark:text-emerald-400 transition"
                >
                  <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 animate-pulse" />
                  <span>Instant Demo Mode</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="bg-slate-50 dark:bg-slate-950/40 p-4 border-t border-slate-250 dark:border-slate-800 text-center text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1 font-mono">
          <Terminal className="h-3.5 w-3.5 text-emerald-505" />
          <span>Active Connection: Direct Firestore Cloud Sandbox</span>
        </div>
      </div>
    </div>
  );
}
