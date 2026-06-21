import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Sparkles, 
  HelpCircle, 
  Settings2, 
  TrendingUp, 
  LineChart, 
  BookOpen, 
  BrainCircuit, 
  ArrowRight, 
  ArrowLeft, 
  CheckCircle2, 
  Activity,
  Award
} from "lucide-react";

interface OnboardingTutorialProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: string;
  onChangeTab: (tab: string) => void;
  traderType: string;
  capital: number;
}

interface StepDefinition {
  title: string;
  targetTab: string;
  description: string;
  content: React.ReactNode;
}

export default function OnboardingTutorial({
  isOpen,
  onClose,
  activeTab,
  onChangeTab,
  traderType,
  capital
}: OnboardingTutorialProps) {
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [completedParticles, setCompletedParticles] = useState<boolean>(false);
  const completionCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Navigate tabs based on step transition
  const steps: StepDefinition[] = [
    {
      title: "Welcome to TradeCraft AI",
      targetTab: "dashboard",
      description: "Let's align your risk preferences and review how this journal guides you toward masterclass trading consistency.",
      content: (
        <div className="space-y-3 text-slate-600 dark:text-slate-300">
          <p className="text-xs leading-relaxed">
            As a <span className="text-indigo-600 dark:text-indigo-400 font-bold uppercase tracking-wider">{traderType} trader</span> backrolled with <span className="text-emerald-600 dark:text-emerald-400 font-bold">₹{capital.toLocaleString()}</span>, you are equipped to scale. 
          </p>
          <div className="grid grid-cols-3 gap-2 pt-2">
            <div className="bg-white dark:bg-[#0e1117] border border-slate-150 dark:border-white/10 rounded-xl p-2.5 text-center shadow-sm">
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block uppercase">Win-Rate</span>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-300">Target &gt;60%</span>
            </div>
            <div className="bg-white dark:bg-[#0e1117] border border-slate-150 dark:border-white/10 rounded-xl p-2.5 text-center shadow-sm">
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block uppercase">ROI Factor</span>
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-300">Risk/Reward</span>
            </div>
            <div className="bg-white dark:bg-[#0e1117] border border-slate-150 dark:border-white/10 rounded-xl p-2.5 text-center shadow-sm">
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block uppercase">Auto-XIRR</span>
              <span className="text-xs font-bold text-violet-605 dark:text-violet-305">True CAGR</span>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 italic">
            This module dynamically maps statistics so you spot emotional correlations instantly.
          </p>
        </div>
      )
    },
    {
      title: "Settings Playbook & Preferences",
      targetTab: "profile",
      description: "Define custom systems, register strategies, and adapt starting capital conditions.",
      content: (
        <div className="space-y-3 text-slate-600 dark:text-slate-300">
          <p className="text-xs leading-relaxed">
            Under the <span className="text-indigo-600 dark:text-indigo-400 font-bold font-mono">Profile & Playbooks</span> page:
          </p>
          <ul className="space-y-2 text-xs">
            <li className="flex items-start gap-1.5">
              <span className="text-emerald-600 dark:text-emerald-450 mt-0.5 font-bold">✓</span>
              <span><strong>Register Playbooks</strong>: Create setup models (like VWAP pullbacks or breakout entries) to compare their side-by-side performance metrics.</span>
            </li>
            <li className="flex items-start gap-1.5">
              <span className="text-emerald-600 dark:text-emerald-450 mt-0.5 font-bold">✓</span>
              <span><strong>Update Preferences</strong>: Toggle global dark/light theme, tweak risk profile thresholds, and top up account balances.</span>
            </li>
          </ul>
        </div>
      )
    },
    {
      title: "Logging Your First Trade",
      targetTab: "active",
      description: "Log active trade records, monitor real-time exposure, and exit positions cleanly.",
      content: (
        <div className="space-y-2.5 text-slate-600 dark:text-slate-300 text-xs">
          <p>
            Trigger capital outflows on the <span className="text-indigo-600 dark:text-indigo-400 font-bold font-mono">Active Capital</span> tab:
          </p>
          <div className="bg-white dark:bg-[#0e1117] border border-slate-150 dark:border-white/10 p-3 rounded-2xl space-y-1.5 shadow-sm">
            <div className="flex justify-between items-center text-[11px] gap-2">
              <span className="text-indigo-600 dark:text-indigo-300 font-bold">STEP 1: Log entry points</span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">Specify buy/sell, price, quantity, and tags</span>
            </div>
            <div className="flex justify-between items-center text-[11px] gap-2">
              <span className="text-indigo-600 dark:text-indigo-300 font-bold">STEP 2: Map Emotion</span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">Log entry emotional state (Stressed, Calm, Confident)</span>
            </div>
            <div className="flex justify-between items-center text-[11px] gap-2">
              <span className="text-indigo-600 dark:text-indigo-300 font-bold">STEP 3: Monitor & Exit</span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">Exit when stops trigger or goals compile</span>
            </div>
          </div>
        </div>
      )
    },
    {
      title: "Understanding Dashboard Metrics",
      targetTab: "dashboard",
      description: "Analyze core risk parameters computed dynamically using actual cashflows.",
      content: (
        <div className="space-y-3 text-slate-600 dark:text-slate-300 text-xs">
          <div className="space-y-2">
            <div className="bg-slate-100/60 dark:bg-black/20 p-2.5 rounded-xl border border-slate-150 dark:border-white/5">
              <span className="text-emerald-600 dark:text-emerald-400 font-bold uppercase block text-[10px]">1. Win/Loss Ratio</span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Calculates profitable exits relative to total trades. Institutional standard relies on keeping averages higher.</p>
            </div>
            <div className="bg-slate-100/60 dark:bg-black/20 p-2.5 rounded-xl border border-slate-150 dark:border-white/5">
              <span className="text-indigo-600 dark:text-indigo-400 font-bold uppercase block text-[10px]">2. Return on Investment (ROI)</span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Measures localized percentage trade gains relative to allocated capital.</p>
            </div>
            <div className="bg-slate-100/60 dark:bg-black/20 p-2.5 rounded-xl border border-slate-150 dark:border-white/5">
              <span className="text-violet-600 dark:text-violet-405 font-bold uppercase block text-[10px]">3. True XIRR (Internal Rate of Return)</span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Uses dates and cashflows to calculate annualized compound yield rate. Represents true bankroll acceleration.</p>
            </div>
          </div>
        </div>
      )
    },
    {
      title: "AI Coaching & Closed Archives",
      targetTab: "closed",
      description: "Review historical closed trades, configure search queries, and request AI coach critiques.",
      content: (
        <div className="space-y-3 text-slate-600 dark:text-slate-300 text-xs">
          <p>
            On the <span className="text-indigo-600 dark:text-indigo-400 font-bold font-mono">Closed & Feedback</span> tab, select filters or trigger deep analyses:
          </p>
          <ul className="space-y-1.5 list-disc pl-4 text-slate-500 dark:text-slate-400">
            <li><strong>Strategy filter</strong>: Target specific playbook systems.</li>
            <li><strong>Full search</strong>: Query trade notes, logs, and technical indicators.</li>
            <li><strong>Interactive AI analysis</strong>: Summons Gemini on-demand to process logs and identify emotional blind-spots!</li>
          </ul>
        </div>
      )
    },
    {
      title: "Complete 3D Constellation Flow",
      targetTab: "dashboard",
      description: "Your risk environment is fully aligned. Let's synchronize the particle mesh constellation.",
      content: (
        <div className="space-y-3 text-slate-600 dark:text-slate-300">
          <p className="text-xs leading-relaxed">
            TradeCraft AI organizes chaotic price noise into clean mathematical structures. Observe your trades and emotional states forming a secure, stable mesh balance.
          </p>
          <div className="flex items-center gap-2.5 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-400/20 p-3 rounded-xl">
            <Award className="h-5 w-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span className="text-[11px] text-indigo-805 dark:text-indigo-200">
              Click <strong>"Complete Synchronization"</strong> below to execute the 3D particle system transformation sequence and unlock your journal.
            </span>
          </div>
        </div>
      )
    }
  ];

  // Adjust active tab to targeted step tab
  useEffect(() => {
    if (isOpen) {
      onChangeTab(steps[currentStep].targetTab);
    }
  }, [currentStep, isOpen]);

  // Handle completion canvas 3D animation
  useEffect(() => {
    if (currentStep !== 5 || !isOpen) return;

    const canvas = completionCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let w = (canvas.width = canvas.parentElement?.clientWidth || 400);
    let h = (canvas.height = 180);

    interface OnboardParticle {
      x: number;
      y: number;
      angle: number;
      distance: number;
      speed: number;
      size: number;
      color: string;
    }

    const particles: OnboardParticle[] = [];
    const pCount = 80;

    for (let i = 0; i < pCount; i++) {
      const isGreen = Math.random() > 0.4;
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        angle: Math.random() * Math.PI * 2,
        distance: Math.random() * 80 + 30,
        speed: Math.random() * 0.02 + 0.005,
        size: Math.random() * 2 + 1,
        color: isGreen ? "rgba(34, 197, 94, 0.7)" : "rgba(99, 102, 241, 0.7)"
      });
    }

    let frame = 0;
    const animate = () => {
      ctx.clearRect(0, 0, w, h);
      frame++;

      const cx = w / 2;
      const cy = h / 2;

      // Draw standard coordinate grids
      ctx.strokeStyle = "rgba(255,255,255,0.03)";
      ctx.beginPath();
      ctx.arc(cx, cy, 50, 0, Math.PI * 2);
      ctx.arc(cx, cy, 90, 0, Math.PI * 2);
      ctx.stroke();

      // Connect particles with neat visual web
      particles.forEach((p, idx) => {
        p.angle += p.speed;
        
        // Target spiral collapsing constellation
        let targetX = cx + Math.cos(p.angle) * p.distance;
        let targetY = cy + Math.sin(p.angle) * p.distance;

        if (completedParticles) {
          // Spiraling and exploding sequence
          p.distance = Math.max(0, p.distance - 2);
          p.speed += 0.002;
        }

        p.x += (targetX - p.x) * 0.1;
        p.y += (targetY - p.y) * 0.1;

        // Draw particle
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();

        // Join connections to nearby partners
        for (let j = idx + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const distance = Math.hypot(p.x - p2.x, p.y - p2.y);
          if (distance < 45) {
            ctx.strokeStyle = `rgba(165, 180, 252, ${0.15 * (1 - distance / 45)})`;
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        }
      });

      // Central core rendering
      ctx.fillStyle = completedParticles ? "rgba(255, 255, 255, 0.9)" : "rgba(99, 102, 241, 0.4)";
      ctx.shadowBlur = completedParticles ? 20 : 5;
      ctx.shadowColor = "rgb(129, 140, 248)";
      ctx.beginPath();
      ctx.arc(cx, cy, completedParticles ? Math.min(25, frame) : 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0; // reset

      animId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [currentStep, isOpen, completedParticles]);

  if (!isOpen) return null;

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      // Trigger collapse animation first, then complete
      setCompletedParticles(true);
      setTimeout(() => {
        localStorage.setItem("journal_onboarded_completed", "true");
        onClose();
        setCurrentStep(0);
        setCompletedParticles(false);
      }, 1250);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-md p-4 animate-fade-in">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="w-full max-w-lg max-h-[90vh] sm:max-h-[640px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl overflow-hidden shadow-2xl flex flex-col text-slate-800 dark:text-white transition-colors duration-300"
      >
        {/* Step progress bar */}
        <div className="h-1 bg-slate-100 dark:bg-slate-850 w-full flex">
          {steps.map((_, idx) => (
            <div 
              key={idx} 
              className={`h-full flex-1 transition-all duration-300 ${
                idx <= currentStep ? "bg-indigo-600 dark:bg-indigo-500" : "bg-slate-100 dark:bg-slate-800"
              }`}
            />
          ))}
        </div>

        {/* Header banner */}
        <div className="p-5 border-b border-slate-100 dark:border-white/10 bg-slate-50 dark:bg-gradient-to-r dark:from-indigo-950 dark:to-slate-900 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400 animate-pulse" />
            <span className="text-xs font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-200">
              Interactive Guide ({currentStep + 1} of {steps.length})
            </span>
          </div>
          <button 
            onClick={() => {
              localStorage.setItem("journal_onboarded_completed", "true");
              onClose();
            }}
            className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white text-[11px] font-black bg-slate-200/50 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 px-3 py-1.5 rounded-lg transition-transform cursor-pointer active:scale-95"
          >
            Skip Tutorial
          </button>
        </div>

        {/* Content body */}
        <div className="p-5 sm:p-6 space-y-4 flex-1 overflow-y-auto no-scrollbar">
          <div className="space-y-1">
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              {currentStep === 0 && <HelpCircle className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />}
              {currentStep === 1 && <Settings2 className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />}
              {currentStep === 2 && <Activity className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />}
              {currentStep === 3 && <LineChart className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />}
              {currentStep === 4 && <BookOpen className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />}
              {currentStep === 5 && <BrainCircuit className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />}
              {steps[currentStep].title}
            </h2>
            <p className="text-[11.5px] text-slate-505 dark:text-slate-400 leading-relaxed">
              {steps[currentStep].description}
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-[#0c0d10]/40 border border-slate-150 dark:border-white/5 rounded-2xl p-4 min-h-[145px] flex flex-col justify-center">
            {steps[currentStep].content}
          </div>

          {/* Render collapse canvas for final step */}
          {currentStep === 5 && (
            <div className="border border-indigo-200 dark:border-indigo-500/20 rounded-2xl overflow-hidden bg-slate-950 relative shadow-inner">
              <canvas ref={completionCanvasRef} className="w-full block" />
              <div className="absolute top-1.5 left-2.5 text-[8px] font-mono text-slate-550 uppercase tracking-widest">
                Mesh Align Core state: {completedParticles ? "SPIRALING EXPOSURE" : "STABLE EQUILIBRIUM"}
              </div>
            </div>
          )}
        </div>

        {/* Footer navigation */}
        <div className="p-5 border-t border-slate-100 dark:border-white/10 bg-slate-50 dark:bg-slate-950/50 flex justify-between items-center shrink-0">
          <button
            onClick={handleBack}
            disabled={currentStep === 0}
            className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white disabled:opacity-30 disabled:pointer-events-none transition font-black cursor-pointer active:scale-95"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>

          <button
            onClick={handleNext}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 dark:hover:bg-indigo-505 text-white text-xs font-black py-2.5 px-5 rounded-xl shadow-lg shadow-indigo-100 dark:shadow-none transition-all cursor-pointer active:scale-95"
          >
            {currentStep === steps.length - 1 ? (
              <>
                Complete Synchronization
                <CheckCircle2 className="h-4 w-4" />
              </>
            ) : (
              <>
                Next Step
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
