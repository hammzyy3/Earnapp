import express from "express";
import path from "path";
import crypto from "crypto";
import { initializeApp } from "firebase/app";
import { getDatabase, ref, get, set } from "firebase/database";
import { createServer as createViteServer } from "vite";

// Firebase Config provided by the user
const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || "AIzaSyA14Gu3oJO19CZJASZ7Q-msP2CtfM-HzoM",
  authDomain: "telegoldworld.firebaseapp.com",
  databaseURL: "https://telegoldworld-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "telegoldworld",
  storageBucket: "telegoldworld.firebasestorage.app",
  messagingSenderId: "367232590068",
  appId: "1:367232590068:web:e7a1ed7eac967a7a8f7ea1"
};

// Initialize Firebase Realtime Database
const firebaseApp = initializeApp(firebaseConfig);
const db = getDatabase(firebaseApp);

// Standard Telegram User interface
interface DBUser {
  id: number;
  first_name: string;
  username: string;
  gold: number;
  energy: number;
  level: number;
  maxEnergy: number;
  lastEnergyUpdate: number;
  refillAdsWatchedToday: number;
  lastRefillAdWatchDay: string;
  bonusAdsWatchedToday: number;
  lastBonusAdWatchDay: string;
  lastBonusAdWatchTime: number;
  boosterActiveUntil: number;
}

const DEFAULT_MAX_ENERGY = 50;

// Helper to calculate energy upgrade cost: 300 * (1.2 ^ (level - 1))
function getUpgradeCost(level: number): number {
  return Math.round(300 * Math.pow(1.2, level - 1));
}

// Helper to parse and extract user from initData safely
function extractTelegramUser(initData: string) {
  if (!initData) return null;
  const params = new URLSearchParams(initData);
  const userStr = params.get("user");
  if (!userStr) return null;
  try {
    return JSON.parse(userStr);
  } catch (e) {
    return null;
  }
}

// Secure HMAC SHA256 Signature verification for Telegram WebApp
function verifyTelegramInitData(initData: string, botToken: string): boolean {
  if (!initData || !botToken) return false;
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get("hash");
    if (!hash) return false;

    params.delete("hash");
    const keys = Array.from(params.keys()).sort();
    const dataCheckString = keys.map(key => `${key}=${params.get(key)}`).join("\n");

    const secretKey = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
    const hmac = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");

    return hmac === hash;
  } catch (e) {
    return false;
  }
}

// Get current date string in YYYY-MM-DD
function getTodayString() {
  return new Date().toISOString().split("T")[0];
}

// Process passive energy regeneration (1 energy per 60 seconds)
function regenerateEnergy(user: DBUser): DBUser {
  const now = Date.now();
  const secondsPassed = Math.floor((now - user.lastEnergyUpdate) / 1000);
  const energyToRegen = Math.floor(secondsPassed / 60);

  if (energyToRegen > 0) {
    user.energy = Math.min(user.maxEnergy, user.energy + energyToRegen);
    user.lastEnergyUpdate = user.lastEnergyUpdate + (energyToRegen * 60 * 1000);
  }
  return user;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Middleware to authenticate user using Telegram initData
  const authMiddleware = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const initData = req.headers.authorization;
    if (!initData) {
      return res.status(401).json({ error: "Missing authorization headers" });
    }

    const tgUser = extractTelegramUser(initData);
    if (!tgUser || !tgUser.id) {
      return res.status(401).json({ error: "Invalid user credentials" });
    }

    // If BOT_TOKEN is configured, verify signature strictly to block client-side fraud
    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    if (BOT_TOKEN) {
      const isValid = verifyTelegramInitData(initData, BOT_TOKEN);
      if (!isValid) {
        return res.status(403).json({ error: "Signature verification failed. Untrusted request." });
      }
    }

    req.body.userId = tgUser.id;
    req.body.tgUser = tgUser;
    next();
  };

  // API Route: GET current user stats
  app.get("/api/user-stats", authMiddleware, async (req, res) => {
    const userId = req.body.userId;
    const tgUser = req.body.tgUser;
    const userRef = ref(db, `users/${userId}`);

    try {
      const snapshot = await get(userRef);
      let userData: DBUser;

      if (!snapshot.exists()) {
        // Create initial default user stats
        userData = {
          id: userId,
          first_name: tgUser.first_name || "Gold Digger",
          username: tgUser.username || "",
          gold: 0,
          energy: DEFAULT_MAX_ENERGY,
          level: 1,
          maxEnergy: DEFAULT_MAX_ENERGY,
          lastEnergyUpdate: Date.now(),
          refillAdsWatchedToday: 0,
          lastRefillAdWatchDay: getTodayString(),
          bonusAdsWatchedToday: 0,
          lastBonusAdWatchDay: getTodayString(),
          lastBonusAdWatchTime: 0,
          boosterActiveUntil: 0
        };
        await set(userRef, userData);
      } else {
        userData = snapshot.val() as DBUser;
        // Apply daily counter resets if necessary
        const todayStr = getTodayString();
        let changed = false;

        if (userData.lastRefillAdWatchDay !== todayStr) {
          userData.refillAdsWatchedToday = 0;
          userData.lastRefillAdWatchDay = todayStr;
          changed = true;
        }
        if (userData.lastBonusAdWatchDay !== todayStr) {
          userData.bonusAdsWatchedToday = 0;
          userData.lastBonusAdWatchDay = todayStr;
          changed = true;
        }

        // Run passive energy regeneration
        userData = regenerateEnergy(userData);
        if (changed || userData.lastEnergyUpdate) {
          await set(userRef, userData);
        }
      }

      res.json(userData);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // API Route: Mine gold
  app.post("/api/mine", authMiddleware, async (req, res) => {
    const userId = req.body.userId;
    const userRef = ref(db, `users/${userId}`);

    try {
      const snapshot = await get(userRef);
      if (!snapshot.exists()) {
        return res.status(404).json({ error: "User not found" });
      }

      let user = snapshot.val() as DBUser;
      
      // Regene energy passivly first
      user = regenerateEnergy(user);

      if (user.energy <= 0) {
        return res.status(400).json({ error: "Out of energy! Please watch an ad to refill." });
      }

      // Spend 1 energy
      user.energy -= 1;
      
      // Save last action time for passive regeneration start point
      user.lastEnergyUpdate = Date.now();

      // Random gold between 1 and 3
      let minedGold = Math.floor(Math.random() * 3) + 1;

      // Double Gold booster
      const now = Date.now();
      const isBoosterActive = user.boosterActiveUntil && user.boosterActiveUntil > now;
      if (isBoosterActive) {
        minedGold *= 2;
      }

      user.gold += minedGold;

      await set(userRef, user);
      res.json({ user, mined: minedGold, boosterActive: isBoosterActive });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // API Route: Upgrade Level
  app.post("/api/upgrade", authMiddleware, async (req, res) => {
    const userId = req.body.userId;
    const userRef = ref(db, `users/${userId}`);

    try {
      const snapshot = await get(userRef);
      if (!snapshot.exists()) {
        return res.status(404).json({ error: "User not found" });
      }

      let user = snapshot.val() as DBUser;
      const cost = getUpgradeCost(user.level);

      if (user.gold < cost) {
        return res.status(400).json({ error: `Not enough gold! Need ${cost} gold.` });
      }

      user.gold -= cost;
      user.level += 1;
      user.maxEnergy += 10;
      user.energy = user.maxEnergy; // Automatically fill up energy on level up!
      user.lastEnergyUpdate = Date.now();

      await set(userRef, user);
      res.json(user);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // API Route: Watch Energy Refill Ad (Adsgram/Monetag reward)
  app.post("/api/watch-ad-refill", authMiddleware, async (req, res) => {
    const userId = req.body.userId;
    const userRef = ref(db, `users/${userId}`);

    try {
      const snapshot = await get(userRef);
      if (!snapshot.exists()) {
        return res.status(404).json({ error: "User not found" });
      }

      let user = snapshot.val() as DBUser;
      const todayStr = getTodayString();

      // Reset daily counts on new day
      if (user.lastRefillAdWatchDay !== todayStr) {
        user.refillAdsWatchedToday = 0;
        user.lastRefillAdWatchDay = todayStr;
      }

      if (user.refillAdsWatchedToday >= 20) {
        return res.status(400).json({ error: "You have reached the daily limit of 20 refill ads." });
      }

      // Refill full energy
      user.energy = user.maxEnergy;
      user.refillAdsWatchedToday += 1;
      user.lastEnergyUpdate = Date.now();

      await set(userRef, user);
      res.json(user);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // API Route: Watch Gold Bonus Ad (Adsgram/Monetag reward)
  app.post("/api/watch-ad-bonus", authMiddleware, async (req, res) => {
    const userId = req.body.userId;
    const userRef = ref(db, `users/${userId}`);

    try {
      const snapshot = await get(userRef);
      if (!snapshot.exists()) {
        return res.status(404).json({ error: "User not found" });
      }

      let user = snapshot.val() as DBUser;
      const todayStr = getTodayString();
      const now = Date.now();

      // Reset daily counts on new day
      if (user.lastBonusAdWatchDay !== todayStr) {
        user.bonusAdsWatchedToday = 0;
        user.lastBonusAdWatchDay = todayStr;
      }

      if (user.bonusAdsWatchedToday >= 30) {
        return res.status(400).json({ error: "You have reached the daily limit of 30 bonus ads." });
      }

      // Enforce 30 seconds cooldown
      const secondsSinceLastWatch = Math.floor((now - user.lastBonusAdWatchTime) / 1000);
      if (secondsSinceLastWatch < 30) {
        return res.status(400).json({ error: `Ad cooldown active. Please wait ${30 - secondsSinceLastWatch}s.` });
      }

      // Random gold bonus +100 to +300
      const bonusGold = Math.floor(Math.random() * 201) + 100;
      user.gold += bonusGold;
      user.bonusAdsWatchedToday += 1;
      user.lastBonusAdWatchTime = now;

      await set(userRef, user);
      res.json({ user, bonus: bonusGold });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // API Route: Buy / Activate Double Gold Booster
  app.post("/api/activate-booster", authMiddleware, async (req, res) => {
    const userId = req.body.userId;
    const type = req.body.type; // "ad" or "gold"
    const userRef = ref(db, `users/${userId}`);

    try {
      const snapshot = await get(userRef);
      if (!snapshot.exists()) {
        return res.status(404).json({ error: "User not found" });
      }

      let user = snapshot.val() as DBUser;
      const now = Date.now();

      if (type === "gold") {
        if (user.gold < 200) {
          return res.status(400).json({ error: "Not enough gold! Booster costs 200 gold." });
        }
        user.gold -= 200;
        // Add 5 minutes booster
        const currentActive = Math.max(now, user.boosterActiveUntil || 0);
        user.boosterActiveUntil = currentActive + (5 * 60 * 1000);
      } else {
        // Activate 1 minute booster for free via Ad
        const currentActive = Math.max(now, user.boosterActiveUntil || 0);
        user.boosterActiveUntil = currentActive + (1 * 60 * 1000);
      }

      await set(userRef, user);
      res.json(user);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Vite development integration or static files serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`GoldWorld server running at http://localhost:${PORT}`);
  });
}

startServer();
