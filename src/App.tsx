import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Zap,
  Sparkles,
  User,
  TrendingUp,
  Award,
  Wallet,
  Users,
  CheckSquare,
  ShieldCheck,
  Play,
  RotateCcw,
  Loader2,
  Copy,
  Info,
  ExternalLink,
  ChevronRight,
  Sword,
  Search,
  CheckCircle,
  HelpCircle,
  Coins
} from "lucide-react";
import { TelegramUser, UserStats } from "./types";

// Helper to calculate next upgrade cost
function getUpgradeCost(level: number): number {
  return Math.round(300 * Math.pow(1.2, level - 1));
}

// Simulated active ad campaigns for Adsgram/Monetag demonstration
const AD_CAMPAIGNS = [
  {
    title: "GoldWorld Telegram Bot",
    sponsor: "Adsgram Premium",
    description: "Connect, invite, and secure your $GOLD tokens instantly.",
    image: "https://api.dicebear.com/7.x/identicon/svg?seed=GoldWorld",
    cta: "LAUNCH BOT"
  },
  {
    title: "Monetag Smart Traffic",
    sponsor: "Monetag Publisher Network",
    description: "Earn passive income by sharing your mini app traffic.",
    image: "https://api.dicebear.com/7.x/identicon/svg?seed=Monetag",
    cta: "LEARN MORE"
  },
  {
    title: "Digger NFT Collection",
    sponsor: "TON Blockchain",
    description: "Unlock legendary gold pickaxes with custom multiplier stats.",
    image: "https://api.dicebear.com/7.x/identicon/svg?seed=DiggerNFT",
    cta: "MINT NFT"
  }
];

export default function App() {
  // Current active navigation tab
  const [activeTab, setActiveTab] = useState<"mine" | "pvp" | "wallet" | "friends" | "task" | "rank">("mine");
  
  // Game states synchronized with server
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [isTelegram, setIsTelegram] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Optimistic client states to make mining clicker instantly responsive and lag-free
  const [clientGold, setClientGold] = useState<number>(0);
  const [clientEnergy, setClientEnergy] = useState<number>(50);

  // Animations & Floating texts for tap-clicks
  const [floatingTexts, setFloatingTexts] = useState<{ id: number; x: number; y: number; text: string }[]>([]);
  const [rockScale, setRockScale] = useState(1);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  // Ad Overlay states
  const [adOverlay, setAdOverlay] = useState<{
    visible: boolean;
    rewardType: "refill" | "bonus" | "booster";
    countdown: number;
    campaign: typeof AD_CAMPAIGNS[0];
  } | null>(null);

  // Local device testing configuration (when running outside Telegram)
  const [showTester, setShowTester] = useState(false);
  const [testUser, setTestUser] = useState<TelegramUser>({
    id: 427318361,
    first_name: "Alex",
    last_name: "Nguyễn",
    username: "earngoldworldbot",
    language_code: "en",
    is_premium: true
  });

  // Reference for floating text key count
  const floatIdRef = useRef(0);

  // Generate standard Authorization header from Telegram environment
  const getAuthHeader = () => {
    const tg = window.Telegram?.WebApp;
    if (tg && tg.initData) {
      return tg.initData;
    }
    // Simulated initData encoding for testing backend
    const encodedUser = encodeURIComponent(JSON.stringify(testUser));
    return `query_id=AAH6m_UPAAAAAPqb9Q8-v9Z2&user=${encodedUser}&auth_date=1689500000&hash=mocked_hash_value`;
  };

  // Synchronize stats with server
  const fetchUserStats = async (showLoadingSpinner = false) => {
    if (showLoadingSpinner) setLoading(true);
    try {
      const response = await fetch("/api/user-stats", {
        headers: {
          "Authorization": getAuthHeader(),
          "Content-Type": "application/json"
        }
      });
      if (response.ok) {
        const data = await response.json();
        setUserStats(data);
        // Sync local client metrics
        setClientGold(data.gold);
        setClientEnergy(data.energy);
      } else {
        const err = await response.json();
        triggerToast(err.error || "Failed to fetch player stats", "error");
      }
    } catch (e) {
      console.error(e);
      triggerToast("Server connection error", "error");
    } finally {
      if (showLoadingSpinner) setLoading(false);
    }
  };

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (tg && tg.initDataUnsafe && Object.keys(tg.initDataUnsafe).length > 0) {
      setIsTelegram(true);
      tg.ready();
      tg.expand();
      // Apply theme settings
      if (tg.setHeaderColor) tg.setHeaderColor("#f0f2f5");
    }

    fetchUserStats(true);

    // Passive regeneration sync intervals (every 10 seconds to catch passive energy gains)
    const regenInterval = setInterval(() => {
      fetchUserStats(false);
    }, 10000);

    return () => clearInterval(regenInterval);
  }, [testUser]);

  // Utility to push notification toast
  const triggerToast = (message: string, type: "success" | "error" | "info" = "info") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  // Handle Gold Mining Click with Optimistic UI & background synchronization
  const handleMineClick = async (e: React.MouseEvent<HTMLDivElement>) => {
    if (!userStats) return;

    if (clientEnergy <= 0) {
      triggerToast("No energy left! Please watch an ad to refill.", "error");
      return;
    }

    // Capture tap position for floating text animation
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Trigger visual click animations
    setRockScale(0.92);
    setTimeout(() => setRockScale(1), 80);

    // Dynamic booster check
    const isBoosterActive = userStats.boosterActiveUntil && userStats.boosterActiveUntil > Date.now();
    const goldEarned = (isBoosterActive ? 2 : 1) * (Math.floor(Math.random() * 3) + 1);

    // Optimistically update client stats to feel immediate and butter-smooth
    setClientEnergy(prev => Math.max(0, prev - 1));
    setClientGold(prev => prev + goldEarned);

    // Trigger floating gold count text
    const textId = floatIdRef.current++;
    setFloatingTexts(prev => [
      ...prev,
      {
        id: textId,
        x: clickX,
        y: clickY,
        text: `+${goldEarned} Gold${isBoosterActive ? " 🔥" : ""}`
      }
    ]);

    // Clean up floating text after animation completes
    setTimeout(() => {
      setFloatingTexts(prev => prev.filter(t => t.id !== textId));
    }, 1200);

    // Secure haptic feedback integration
    if (isTelegram && window.Telegram?.WebApp) {
      window.Telegram.WebApp.HapticFeedback.impactOccurred("medium");
    }

    // Call secure server mining endpoint asynchronously
    try {
      const response = await fetch("/api/mine", {
        method: "POST",
        headers: {
          "Authorization": getAuthHeader(),
          "Content-Type": "application/json"
        }
      });
      if (response.ok) {
        const data = await response.json();
        // Update with server-authoritative numbers
        setUserStats(data.user);
        setClientGold(data.user.gold);
        setClientEnergy(data.user.energy);
      } else {
        const err = await response.json();
        triggerToast(err.error || "Mining error occurred", "error");
        // Revert client optimistics on server rejection
        fetchUserStats(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Secure attribute upgrading
  const handleUpgradeLevel = async () => {
    if (!userStats || actionLoading) return;
    const cost = getUpgradeCost(userStats.level);
    if (userStats.gold < cost) {
      triggerToast(`Insufficient Gold. You need ${cost} Gold.`, "error");
      return;
    }

    setActionLoading(true);
    try {
      const response = await fetch("/api/upgrade", {
        method: "POST",
        headers: {
          "Authorization": getAuthHeader(),
          "Content-Type": "application/json"
        }
      });
      if (response.ok) {
        const data = await response.json();
        setUserStats(data);
        setClientGold(data.gold);
        setClientEnergy(data.energy);
        triggerToast(`Level Up! Maximum Energy is now ${data.maxEnergy}!`, "success");
        if (isTelegram && window.Telegram?.WebApp) {
          window.Telegram.WebApp.HapticFeedback.notificationOccurred("success");
        }
      } else {
        const err = await response.json();
        triggerToast(err.error || "Upgrade failed", "error");
      }
    } catch (e) {
      triggerToast("Server connection failure", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // Trigger Adsgram -> Monetag multi-provider interstitial flow
  const handleWatchAdRequest = (type: "refill" | "bonus" | "booster") => {
    if (!userStats) return;

    if (type === "refill" && userStats.refillAdsWatchedToday >= 20) {
      triggerToast("You've reached the limit of 20 refill ads today.", "error");
      return;
    }
    if (type === "bonus" && userStats.bonusAdsWatchedToday >= 30) {
      triggerToast("You've reached the limit of 30 bonus ads today.", "error");
      return;
    }
    if (type === "bonus") {
      const secondsSinceLast = Math.floor((Date.now() - userStats.lastBonusAdWatchTime) / 1000);
      if (secondsSinceLast < 30) {
        triggerToast(`Please wait ${30 - secondsSinceLast}s cooldown before next ad.`, "error");
        return;
      }
    }

    // Set mock ad overlay representing the Adsgram -> Monetag loading sequence
    const randomCampaign = AD_CAMPAIGNS[Math.floor(Math.random() * AD_CAMPAIGNS.length)];
    setAdOverlay({
      visible: true,
      rewardType: type,
      countdown: 6, // 6-second video ad demonstration
      campaign: randomCampaign
    });

    // Start timer countdown simulating rewarded video playback
    const interval = setInterval(() => {
      setAdOverlay(prev => {
        if (!prev) {
          clearInterval(interval);
          return null;
        }
        if (prev.countdown <= 1) {
          clearInterval(interval);
          // Auto-trigger secure verification on close
          setTimeout(() => executeAdReward(type), 100);
          return null;
        }
        return {
          ...prev,
          countdown: prev.countdown - 1
        };
      });
    }, 1000);
  };

  // Perform secure ad reward claiming inside backend server
  const executeAdReward = async (type: "refill" | "bonus" | "booster") => {
    setActionLoading(true);
    try {
      let endpoint = "/api/watch-ad-refill";
      let body = {};
      
      if (type === "bonus") {
        endpoint = "/api/watch-ad-bonus";
      } else if (type === "booster") {
        endpoint = "/api/activate-booster";
        body = { type: "ad" };
      }

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Authorization": getAuthHeader(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });

      if (response.ok) {
        const data = await response.json();
        if (type === "bonus") {
          setUserStats(data.user);
          setClientGold(data.user.gold);
          triggerToast(`Ad Reward: +${data.bonus} Gold Claimed! 💰`, "success");
        } else {
          setUserStats(data);
          setClientEnergy(data.energy);
          setClientGold(data.gold);
          triggerToast(
            type === "refill" 
              ? "Energy fully refilled! Let's mine!" 
              : "Double Gold Booster activated for 1 minute! 🔥", 
            "success"
          );
        }
        if (isTelegram && window.Telegram?.WebApp) {
          window.Telegram.WebApp.HapticFeedback.notificationOccurred("success");
        }
      } else {
        const err = await response.json();
        triggerToast(err.error || "Ad verification failed", "error");
      }
    } catch (e) {
      triggerToast("Ad server verification timeout", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // Purchase temporary booster for 200 gold
  const handlePurchaseBooster = async () => {
    if (!userStats || actionLoading) return;
    if (userStats.gold < 200) {
      triggerToast("Insufficient Gold. Double Booster costs 200 Gold.", "error");
      return;
    }

    setActionLoading(true);
    try {
      const response = await fetch("/api/activate-booster", {
        method: "POST",
        headers: {
          "Authorization": getAuthHeader(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ type: "gold" })
      });

      if (response.ok) {
        const data = await response.json();
        setUserStats(data);
        setClientGold(data.gold);
        triggerToast("Double Gold Booster purchased for 5 minutes! 🚀🔥", "success");
      } else {
        const err = await response.json();
        triggerToast(err.error || "Failed to purchase booster", "error");
      }
    } catch (e) {
      triggerToast("Server connection error", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // Format countdown string
  const formatTimeRemaining = (targetTime: number) => {
    const diff = Math.max(0, targetTime - Date.now());
    const seconds = Math.floor(diff / 1000);
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}:${sec < 10 ? "0" : ""}${sec}`;
  };

  return (
    <div className="min-h-screen bg-[#f0f2f5] text-[#1c1c1e] flex flex-col justify-between select-none font-sans antialiased overflow-x-hidden relative">
      
      {/* Visual background gradient accents */}
      <div className="absolute top-0 left-0 right-0 h-48 bg-gradient-to-b from-[#24A1DE]/10 to-transparent -z-10" />

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-4 left-4 right-4 z-50 p-4 rounded-2xl shadow-xl border flex items-center gap-3 max-w-md mx-auto ${
              toast.type === "success"
                ? "bg-[#e8f5e9] border-[#c8e6c9] text-[#2e7d32]"
                : toast.type === "error"
                ? "bg-[#ffebee] border-[#ffcdd2] text-[#c62828]"
                : "bg-sky-50 border-sky-200 text-sky-800"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle className="w-5 h-5 shrink-0" />
            ) : (
              <Info className="w-5 h-5 shrink-0" />
            )}
            <span className="text-sm font-semibold">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading state spinner on initial launch */}
      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 py-20">
          <div className="relative">
            <div className="w-16 h-16 rounded-full border-4 border-slate-200 border-t-[#24A1DE] animate-spin" />
            <Coins className="w-6 h-6 text-amber-500 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 animate-bounce" />
          </div>
          <div className="text-center">
            <h1 className="text-lg font-bold text-slate-800 tracking-tight">Syncing with GoldWorld...</h1>
            <p className="text-xs text-slate-500 font-medium">Validating secure database connection</p>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-md mx-auto flex-1 flex flex-col justify-start p-4 gap-4 pb-28">
          
          {/* Header Bar */}
          <header className="flex justify-between items-center bg-white rounded-3xl p-4 shadow-sm border border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-500 flex items-center justify-center text-white font-bold text-sm shadow-md">
                GW
              </div>
              <div>
                <h1 className="text-sm font-black text-slate-800 tracking-wide">GOLDWORLD</h1>
                <p className="text-[10px] text-slate-500 font-bold tracking-widest">BOT: @earngoldworldbot</p>
              </div>
            </div>

            {/* Simulated environment button */}
            {!isTelegram && (
              <button
                onClick={() => setShowTester(!showTester)}
                className={`text-[10px] font-bold px-3 py-1.5 rounded-xl border tracking-wide transition-all ${
                  showTester
                    ? "bg-amber-50 text-amber-700 border-amber-200"
                    : "bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100"
                }`}
              >
                TEST CREDENTIALS
              </button>
            )}
          </header>

          {/* Test User Editor Modal Box */}
          <AnimatePresence>
            {showTester && !isTelegram && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-white border border-slate-200 rounded-3xl p-4 flex flex-col gap-3 shadow-md overflow-hidden"
              >
                <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-amber-500" />
                    Simulated TG Session
                  </span>
                  <button onClick={() => setShowTester(false)} className="text-[10px] font-bold text-slate-400 hover:text-slate-600">CLOSE</button>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="flex flex-col gap-1">
                    <label className="text-slate-400 font-bold text-[10px]">TG First Name</label>
                    <input
                      type="text"
                      className="bg-slate-50 border border-slate-200 rounded-xl p-2 text-slate-800 font-semibold focus:outline-none"
                      value={testUser.first_name}
                      onChange={e => setTestUser(prev => ({ ...prev, first_name: e.target.value }))}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-slate-400 font-bold text-[10px]">TG Username</label>
                    <input
                      type="text"
                      className="bg-slate-50 border border-slate-200 rounded-xl p-2 text-slate-800 font-semibold focus:outline-none"
                      value={testUser.username || ""}
                      onChange={e => setTestUser(prev => ({ ...prev, username: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="bg-slate-50 rounded-2xl p-2.5 text-[11px] text-slate-500 font-medium">
                  Modifying inputs mimics opening the app under different Telegram credentials. State persists securely in Firebase per user.
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Active Navigation Views */}
          <AnimatePresence mode="wait">
            
            {/* 1. MINE TAB (The main interactive game page) */}
            {activeTab === "mine" && userStats && (
              <motion.div
                key="mine-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col gap-4"
              >
                {/* Stats Dashboard Card */}
                <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex flex-col gap-4 relative overflow-hidden">
                  <div className="absolute right-0 top-0 w-24 h-24 bg-amber-400/5 rounded-full blur-2xl" />
                  
                  <div className="flex justify-between items-center">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-slate-400 font-black tracking-widest uppercase">GOLD COINS</span>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl font-black text-slate-900 font-mono tracking-tight">{clientGold}</span>
                        <span className="text-xs font-bold text-amber-500">$GOLD</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end">
                      <span className="text-[10px] text-[#707579] font-black tracking-widest uppercase">MINER LEVEL</span>
                      <span className="text-lg font-black text-slate-800">LV.{userStats.level}</span>
                    </div>
                  </div>

                  {/* Level Progress Indicator */}
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between text-[11px] font-semibold text-slate-500">
                      <span>Max Energy: {userStats.maxEnergy} max</span>
                      <span>Next Level: LV.{userStats.level + 1}</span>
                    </div>
                    
                    {/* Double gold active countdown state */}
                    {userStats.boosterActiveUntil && userStats.boosterActiveUntil > Date.now() && (
                      <div className="flex items-center gap-1.5 self-start bg-gradient-to-r from-amber-500 to-orange-500 text-white px-2.5 py-1 rounded-full text-[10px] font-black animate-pulse mt-1">
                        <Zap className="w-3 h-3 fill-white" />
                        <span>2X DOUBLE GOLD ACTIVE: {formatTimeRemaining(userStats.boosterActiveUntil)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Golden Nugget Clicker Stage */}
                <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm py-12 flex flex-col items-center justify-center relative overflow-hidden">
                  
                  {/* Absolute subtle glowing stars */}
                  <div className="absolute top-10 left-10 text-amber-200 animate-ping duration-1000"><Sparkles className="w-5 h-5" /></div>
                  <div className="absolute bottom-12 right-12 text-amber-300 animate-pulse"><Sparkles className="w-4 h-4" /></div>

                  {/* Gold Tapping Nugget target */}
                  <div 
                    onClick={handleMineClick}
                    style={{ transform: `scale(${rockScale})` }}
                    className="relative w-56 h-56 rounded-full bg-gradient-to-tr from-amber-500 via-yellow-400 to-yellow-300 shadow-[0_20px_50px_rgba(245,158,11,0.25)] flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95 duration-75 group"
                  >
                    {/* Golden Nugget core texture illustration */}
                    <div className="absolute inset-2 rounded-full border-4 border-dashed border-white/20" />
                    <div className="w-44 h-44 rounded-full bg-gradient-to-bl from-yellow-500 via-amber-600 to-yellow-600 shadow-inner flex flex-col items-center justify-center">
                      <Coins className="w-20 h-20 text-yellow-100 drop-shadow-md animate-bounce duration-1000" />
                      <span className="text-[10px] font-black tracking-widest text-yellow-100 mt-2 uppercase">TAP TO MINE</span>
                    </div>

                    {/* Render client floating action reward values */}
                    {floatingTexts.map(t => (
                      <span
                        key={t.id}
                        style={{ left: t.x, top: t.y }}
                        className="absolute text-xl font-extrabold text-amber-500 font-mono tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] animate-float-up pointer-events-none select-none"
                      >
                        {t.text}
                      </span>
                    ))}
                  </div>

                  {/* Energy Meter Layout */}
                  <div className="w-full max-w-xs mt-8 px-4 flex flex-col gap-2">
                    <div className="flex justify-between items-center text-xs font-bold text-slate-700">
                      <div className="flex items-center gap-1">
                        <Zap className="w-4 h-4 fill-amber-500 text-amber-500" />
                        <span>ENERGY</span>
                      </div>
                      <span className="font-mono">{clientEnergy} / {userStats.maxEnergy}</span>
                    </div>

                    {/* Energy Bar Slider */}
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50">
                      <div 
                        style={{ width: `${(clientEnergy / userStats.maxEnergy) * 100}%` }}
                        className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-full transition-all duration-100"
                      />
                    </div>
                  </div>
                </div>

                {/* Upgrades, Refills, and Ad Booster Panels */}
                <div className="grid grid-cols-2 gap-3">
                  
                  {/* Energy Cap upgrade */}
                  <button
                    onClick={handleUpgradeLevel}
                    disabled={actionLoading}
                    className="bg-white hover:bg-slate-50 border border-slate-100 rounded-2xl p-4 shadow-sm text-left flex flex-col justify-between gap-4 transition active:scale-95 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center text-amber-600">
                        <TrendingUp className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-black text-slate-800">LEVEL UP</div>
                        <div className="text-[9px] text-slate-400 font-bold uppercase">+10 Energy Max</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between w-full border-t border-slate-100 pt-2.5">
                      <span className="text-[10px] text-slate-400 font-bold">COST:</span>
                      <span className="text-xs font-black text-amber-600 font-mono">{getUpgradeCost(userStats.level)} Gold</span>
                    </div>
                  </button>

                  {/* Buy Booster with Gold */}
                  <button
                    onClick={handlePurchaseBooster}
                    disabled={actionLoading || userStats.gold < 200}
                    className="bg-white hover:bg-slate-50 disabled:opacity-60 border border-slate-100 rounded-2xl p-4 shadow-sm text-left flex flex-col justify-between gap-4 transition active:scale-95 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600">
                        <Zap className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-black text-slate-800">2X BOOST (5M)</div>
                        <div className="text-[9px] text-slate-400 font-bold uppercase">Pay with Gold</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between w-full border-t border-slate-100 pt-2.5">
                      <span className="text-[10px] text-slate-400 font-bold">COST:</span>
                      <span className="text-xs font-black text-purple-600 font-mono">200 Gold</span>
                    </div>
                  </button>

                </div>

                {/* Ads Rewards Section (Adsgram and Monetag Integration showcase) */}
                <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-black text-slate-800 tracking-wide flex items-center gap-1.5">
                      <Play className="w-4 h-4 text-emerald-500 fill-emerald-500" />
                      SPONSORED REWARDED ADS
                    </span>
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full font-bold">Adsgram + Monetag</span>
                  </div>

                  <div className="flex flex-col gap-3">
                    
                    {/* Energy Refill Ad */}
                    <div className="flex justify-between items-center bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
                      <div>
                        <div className="text-xs font-black text-slate-800">Refill Energy</div>
                        <p className="text-[10px] text-slate-400 font-semibold">Instantly recharge full energy state ({userStats.refillAdsWatchedToday}/20 daily)</p>
                      </div>
                      <button
                        onClick={() => handleWatchAdRequest("refill")}
                        disabled={actionLoading || userStats.refillAdsWatchedToday >= 20}
                        className="px-3 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-black shadow-sm transition active:scale-95 disabled:opacity-50"
                      >
                        WATCH
                      </button>
                    </div>

                    {/* Gold Bonus Ad */}
                    <div className="flex justify-between items-center bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
                      <div>
                        <div className="text-xs font-black text-slate-800">Claim Gold Bonus</div>
                        <p className="text-[10px] text-slate-400 font-semibold">Receive random +100 to 300 Gold ({userStats.bonusAdsWatchedToday}/30 daily)</p>
                      </div>
                      <button
                        onClick={() => handleWatchAdRequest("bonus")}
                        disabled={actionLoading || userStats.bonusAdsWatchedToday >= 30}
                        className="px-3 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-black shadow-sm transition active:scale-95 disabled:opacity-50"
                      >
                        WATCH
                      </button>
                    </div>

                    {/* 1 Minute Booster Ad */}
                    <div className="flex justify-between items-center bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
                      <div>
                        <div className="text-xs font-black text-slate-800">Double Gold Booster</div>
                        <p className="text-[10px] text-slate-400 font-semibold">Watch sponsored video to active double gold mining for 1M</p>
                      </div>
                      <button
                        onClick={() => handleWatchAdRequest("booster")}
                        disabled={actionLoading}
                        className="px-3 py-2 bg-[#8e44ad] hover:bg-[#7d3c98] text-white rounded-xl text-xs font-black shadow-sm transition active:scale-95"
                      >
                        WATCH
                      </button>
                    </div>

                  </div>
                </div>

              </motion.div>
            )}

            {/* 2. PVP TAB PLACEHOLDER */}
            {activeTab === "pvp" && (
              <motion.div
                key="pvp-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col items-center justify-center text-center gap-5 py-12"
              >
                <div className="w-16 h-16 rounded-full bg-rose-50 flex items-center justify-center text-rose-500 shadow-inner">
                  <Sword className="w-8 h-8" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-800">PvP Battle Arena</h2>
                  <p className="text-xs text-slate-500 max-w-xs mt-2 font-medium">
                    Compete directly in dual-tap multiplayer battles! Steal gold from opponents, rank up in seasonal leagues, and unlock reward crates.
                  </p>
                </div>
                <div className="px-4 py-2.5 bg-rose-50 border border-rose-100 rounded-2xl text-xs font-black text-rose-700 animate-pulse">
                  LEAGUE STARTING IN: 12 DAYS
                </div>
              </motion.div>
            )}

            {/* 3. WALLET TAB PLACEHOLDER */}
            {activeTab === "wallet" && (
              <motion.div
                key="wallet-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col items-center justify-center text-center gap-5 py-12"
              >
                <div className="w-16 h-16 rounded-full bg-sky-50 flex items-center justify-center text-sky-500 shadow-inner">
                  <Wallet className="w-8 h-8" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-800">Crypto Web3 Integration</h2>
                  <p className="text-xs text-slate-500 max-w-xs mt-2 font-medium">
                    Connect your TON Blockchain wallet to transfer $GOLD points into real tokens on DEX exchanges.
                  </p>
                </div>
                <button 
                  onClick={() => triggerToast("TON Connect standard is simulated - Wallet integration coming next!", "info")}
                  className="px-6 py-3 bg-[#24A1DE] hover:bg-sky-600 text-white text-xs font-black rounded-2xl shadow-sm transition active:scale-95 flex items-center gap-1.5"
                >
                  <ExternalLink className="w-4 h-4" />
                  CONNECT TON WALLET
                </button>
              </motion.div>
            )}

            {/* 4. FRIENDS TAB PLACEHOLDER */}
            {activeTab === "friends" && (
              <motion.div
                key="friends-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col gap-4"
              >
                <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col items-center justify-center text-center gap-5 py-10">
                  <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-500 shadow-inner">
                    <Users className="w-8 h-8" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-slate-800">Referral Program</h2>
                    <p className="text-xs text-slate-500 max-w-xs mt-2 font-medium">
                      Invite friends and receive +500 Gold tokens per active user registration. Premium users give +1,500 Gold bonus!
                    </p>
                  </div>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText("https://t.me/earngoldworldbot/app");
                      triggerToast("Bot invite link copied!", "success");
                    }}
                    className="px-6 py-3 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-black rounded-2xl shadow-sm transition active:scale-95 flex items-center gap-1.5"
                  >
                    <Copy className="w-4 h-4" />
                    COPY BOT INVITE LINK
                  </button>
                </div>

                <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex flex-col gap-3">
                  <span className="text-xs font-black text-slate-800">YOUR REFERRED SQUAD (0)</span>
                  <div className="text-center py-6 text-xs text-slate-400 font-medium italic bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    Your referral queue is empty. Go invite friends!
                  </div>
                </div>
              </motion.div>
            )}

            {/* 5. TASK TAB PLACEHOLDER */}
            {activeTab === "task" && (
              <motion.div
                key="task-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col gap-4"
              >
                <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex flex-col gap-4">
                  <div className="border-b border-slate-100 pb-2">
                    <h2 className="text-sm font-black text-slate-800">DAILY MISSIONS</h2>
                    <p className="text-[10px] text-slate-400 font-bold uppercase mt-0.5">Complete to claim large bonus gold packages</p>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    
                    {/* Task 1 */}
                    <div className="flex justify-between items-center bg-slate-50 border border-slate-100 rounded-2xl p-3">
                      <div>
                        <div className="text-xs font-bold text-slate-800">Join Telegram Channel</div>
                        <span className="text-[10px] text-[#4caf50] font-black">+1,000 $GOLD</span>
                      </div>
                      <button 
                        onClick={() => triggerToast("Navigating to Official Channel...", "info")}
                        className="px-3.5 py-2 bg-sky-500 text-white text-xs font-black rounded-xl hover:bg-sky-600 transition"
                      >
                        JOIN
                      </button>
                    </div>

                    {/* Task 2 */}
                    <div className="flex justify-between items-center bg-slate-50 border border-slate-100 rounded-2xl p-3">
                      <div>
                        <div className="text-xs font-bold text-slate-800">Follow GoldWorld Twitter/X</div>
                        <span className="text-[10px] text-[#4caf50] font-black">+800 $GOLD</span>
                      </div>
                      <button 
                        onClick={() => triggerToast("Navigating to Twitter/X profile...", "info")}
                        className="px-3.5 py-2 bg-slate-800 text-white text-xs font-black rounded-xl hover:bg-slate-900 transition"
                      >
                        FOLLOW
                      </button>
                    </div>

                    {/* Task 3 */}
                    <div className="flex justify-between items-center bg-slate-50 border border-slate-100 rounded-2xl p-3">
                      <div>
                        <div className="text-xs font-bold text-slate-800">Invite 3 Active Friends</div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase">Progress: 0/3</span>
                      </div>
                      <button 
                        onClick={() => setActiveTab("friends")}
                        className="px-3.5 py-2 bg-slate-200 text-slate-700 text-xs font-black rounded-xl hover:bg-slate-300 transition"
                      >
                        GO
                      </button>
                    </div>

                  </div>
                </div>
              </motion.div>
            )}

            {/* 6. RANK TAB PLACEHOLDER */}
            {activeTab === "rank" && (
              <motion.div
                key="rank-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex flex-col gap-4"
              >
                <div className="border-b border-slate-100 pb-2">
                  <h2 className="text-sm font-black text-slate-800">GLOBAL LEADERBOARD</h2>
                  <p className="text-[10px] text-slate-400 font-bold uppercase mt-0.5">Top Gold Diggers of the season</p>
                </div>

                <div className="flex flex-col gap-2">
                  
                  {/* Leader rank 1 */}
                  <div className="flex justify-between items-center bg-gradient-to-r from-amber-50 to-transparent p-3 rounded-2xl border border-amber-100">
                    <div className="flex items-center gap-3">
                      <span className="w-6 font-mono text-center font-black text-amber-600 text-lg">1</span>
                      <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold text-xs">EL</div>
                      <div>
                        <div className="text-xs font-bold text-slate-800">Elon Musk Digger</div>
                        <span className="text-[10px] text-slate-400 font-semibold">LV.99 Expert</span>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-black text-amber-700">1,248,502 GW</span>
                  </div>

                  {/* Leader rank 2 */}
                  <div className="flex justify-between items-center p-3 rounded-2xl border border-slate-50">
                    <div className="flex items-center gap-3">
                      <span className="w-6 font-mono text-center font-black text-slate-400 text-base">2</span>
                      <div className="w-8 h-8 rounded-full bg-slate-400 text-white flex items-center justify-center font-bold text-xs">AN</div>
                      <div>
                        <div className="text-xs font-bold text-slate-800">Alex Nguyễn</div>
                        <span className="text-[10px] text-slate-400 font-semibold">LV.24 Miner</span>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-black text-slate-800">45,821 GW</span>
                  </div>

                  {/* Leader rank 3 */}
                  <div className="flex justify-between items-center p-3 rounded-2xl border border-slate-50">
                    <div className="flex items-center gap-3">
                      <span className="w-6 font-mono text-center font-black text-amber-800 text-base">3</span>
                      <div className="w-8 h-8 rounded-full bg-amber-800 text-white flex items-center justify-center font-bold text-xs">HN</div>
                      <div>
                        <div className="text-xs font-bold text-slate-800">Hùng Nguyễn</div>
                        <span className="text-[10px] text-slate-400 font-semibold">LV.15 Pro</span>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-black text-slate-800">18,502 GW</span>
                  </div>

                </div>
              </motion.div>
            )}

          </AnimatePresence>

        </div>
      )}

      {/* Adsgram -> Monetag Full-screen Interstitial Video Simulation modal */}
      <AnimatePresence>
        {adOverlay && adOverlay.visible && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950 flex flex-col justify-between p-6 text-white"
          >
            {/* Top header status */}
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-1 bg-white/10 px-3 py-1.5 rounded-full text-xs font-semibold backdrop-blur-sm">
                <span className="w-2 h-2 bg-emerald-400 rounded-full animate-ping" />
                <span>Streaming {adOverlay.campaign.sponsor}</span>
              </div>
              <div className="text-sm font-bold font-mono tracking-wider bg-white/20 px-3 py-1.5 rounded-full text-white">
                Reward in {adOverlay.countdown}s
              </div>
            </div>

            {/* Simulated ad visual layout screen */}
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-6 max-w-sm mx-auto">
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-[#24A1DE] to-blue-600 flex items-center justify-center shadow-2xl relative overflow-hidden">
                <img src={adOverlay.campaign.image} alt="Ad sponsor icon" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/10" />
              </div>
              
              <div className="flex flex-col gap-2">
                <h1 className="text-2xl font-black tracking-tight">{adOverlay.campaign.title}</h1>
                <p className="text-sm text-slate-300 font-medium px-4">{adOverlay.campaign.description}</p>
              </div>

              {/* Fake action link click */}
              <button 
                onClick={() => triggerToast(`Navigating to target ${adOverlay.campaign.title} campaign!`, "info")}
                className="px-8 py-3 bg-[#24A1DE] hover:bg-sky-600 text-white text-xs font-black rounded-2xl shadow-lg shadow-sky-500/15 flex items-center gap-2 transition"
              >
                <span>{adOverlay.campaign.cta}</span>
                <ExternalLink className="w-4 h-4" />
              </button>
            </div>

            {/* Bottom info section */}
            <div className="text-center text-[10px] text-slate-500 font-bold uppercase tracking-widest pb-4">
              ADSGRAM INTEGRATION • REWARD GRANTED SECURELY AT ZERO
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Bottom Sticky Navigation Menu Bar */}
      <footer className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 border-t border-slate-100 shadow-[0_-10px_25px_rgba(0,0,0,0.02)] backdrop-blur-md">
        <div className="w-full max-w-md mx-auto grid grid-cols-6 h-18 text-center px-1">
          
          {/* Tab: Mine */}
          <button
            onClick={() => setActiveTab("mine")}
            className={`flex flex-col items-center justify-center gap-1 cursor-pointer transition ${
              activeTab === "mine" ? "text-amber-500" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <Coins className={`w-5 h-5 ${activeTab === "mine" ? "scale-110 drop-shadow-sm fill-amber-100" : ""}`} />
            <span className="text-[10px] font-black tracking-wide">Mine</span>
          </button>

          {/* Tab: PVP */}
          <button
            onClick={() => setActiveTab("pvp")}
            className={`flex flex-col items-center justify-center gap-1 cursor-pointer transition ${
              activeTab === "pvp" ? "text-rose-500" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <Sword className={`w-5 h-5 ${activeTab === "pvp" ? "scale-110" : ""}`} />
            <span className="text-[10px] font-black tracking-wide">PVP</span>
          </button>

          {/* Tab: Wallet */}
          <button
            onClick={() => setActiveTab("wallet")}
            className={`flex flex-col items-center justify-center gap-1 cursor-pointer transition ${
              activeTab === "wallet" ? "text-sky-500" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <Wallet className={`w-5 h-5 ${activeTab === "wallet" ? "scale-110" : ""}`} />
            <span className="text-[10px] font-black tracking-wide">Wallet</span>
          </button>

          {/* Tab: Friends */}
          <button
            onClick={() => setActiveTab("friends")}
            className={`flex flex-col items-center justify-center gap-1 cursor-pointer transition ${
              activeTab === "friends" ? "text-indigo-500" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <Users className={`w-5 h-5 ${activeTab === "friends" ? "scale-110" : ""}`} />
            <span className="text-[10px] font-black tracking-wide">Friends</span>
          </button>

          {/* Tab: Task */}
          <button
            onClick={() => setActiveTab("task")}
            className={`flex flex-col items-center justify-center gap-1 cursor-pointer transition ${
              activeTab === "task" ? "text-slate-800" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <CheckSquare className={`w-5 h-5 ${activeTab === "task" ? "scale-110" : ""}`} />
            <span className="text-[10px] font-black tracking-wide">Task</span>
          </button>

          {/* Tab: Rank */}
          <button
            onClick={() => setActiveTab("rank")}
            className={`flex flex-col items-center justify-center gap-1 cursor-pointer transition ${
              activeTab === "rank" ? "text-[#8e44ad]" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <Award className={`w-5 h-5 ${activeTab === "rank" ? "scale-110" : ""}`} />
            <span className="text-[10px] font-black tracking-wide">Rank</span>
          </button>

        </div>
      </footer>

    </div>
  );
}
