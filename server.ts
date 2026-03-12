import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Initialize SQLite Database
  const db = new Database("study_guide.db");
  db.exec(`
    CREATE TABLE IF NOT EXISTS progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      certification_id TEXT,
      chapter_id INTEGER,
      completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(certification_id, chapter_id)
    );
    
    CREATE TABLE IF NOT EXISTS quiz_scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      certification_id TEXT,
      chapter_id INTEGER,
      score INTEGER,
      total INTEGER,
      taken_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS user_profile (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      experience_level TEXT,
      learning_style TEXT,
      pursued_cert_ids TEXT,
      cert_settings TEXT,
      onboarded BOOLEAN DEFAULT 0,
      points INTEGER DEFAULT 0,
      avatar TEXT DEFAULT '👤',
      theme TEXT DEFAULT 'brand',
      study_time INTEGER DEFAULT 0,
      achievements TEXT DEFAULT '[]',
      last_active DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS point_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source_id TEXT UNIQUE,
      amount INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS purchases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_type TEXT,
      item_id TEXT,
      purchased_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(item_type, item_id)
    );
  `);

  // Migration: Add new columns if they don't exist
  try {
    const profileInfo = db.prepare("PRAGMA table_info(user_profile)").all();
    const hasPursuedCerts = profileInfo.some((col: any) => col.name === "pursued_cert_ids");
    if (!hasPursuedCerts) {
      db.exec("ALTER TABLE user_profile ADD COLUMN pursued_cert_ids TEXT");
      db.exec("ALTER TABLE user_profile ADD COLUMN cert_settings TEXT");
    }
    const hasPoints = profileInfo.some((col: any) => col.name === "points");
    if (!hasPoints) {
      db.exec("ALTER TABLE user_profile ADD COLUMN points INTEGER DEFAULT 0");
      db.exec("ALTER TABLE user_profile ADD COLUMN avatar TEXT DEFAULT '👤'");
      db.exec("ALTER TABLE user_profile ADD COLUMN theme TEXT DEFAULT 'brand'");
      db.exec("ALTER TABLE user_profile ADD COLUMN study_time INTEGER DEFAULT 0");
    }
  } catch (e) {
    console.error("Migration failed:", e);
  }

  app.use(express.json());

  // User Profile Routes
  app.get("/api/profile", (req, res) => {
    const profile = db.prepare("SELECT * FROM user_profile LIMIT 1").get();
    if (profile) {
      const previousLastActive = (profile as any).last_active;
      // Update last_active
      db.prepare("UPDATE user_profile SET last_active = CURRENT_TIMESTAMP WHERE id = ?").run((profile as any).id);
      
      // Parse JSON fields
      try {
        (profile as any).pursued_cert_ids = JSON.parse((profile as any).pursued_cert_ids || "[]");
        (profile as any).cert_settings = JSON.parse((profile as any).cert_settings || "{}");
        (profile as any).achievements = JSON.parse((profile as any).achievements || "[]");
      } catch (e) {
        (profile as any).pursued_cert_ids = [];
        (profile as any).cert_settings = {};
        (profile as any).achievements = [];
      }
      (profile as any).last_active = previousLastActive;
    }
    res.json(profile || null);
  });

  app.post("/api/profile", (req, res) => {
    const { name, experienceLevel, learningStyle, pursuedCertIds, certSettings, achievements } = req.body;
    const existing = db.prepare("SELECT id FROM user_profile LIMIT 1").get();
    
    const pursuedCertsStr = JSON.stringify(pursuedCertIds || []);
    const certSettingsStr = JSON.stringify(certSettings || {});
    const achievementsStr = JSON.stringify(achievements || []);

    if (existing) {
      db.prepare(`
        UPDATE user_profile 
        SET name = ?, experience_level = ?, learning_style = ?, pursued_cert_ids = ?, cert_settings = ?, achievements = ?, onboarded = 1
        WHERE id = ?
      `).run(name, experienceLevel, learningStyle, pursuedCertsStr, certSettingsStr, achievementsStr, (existing as any).id);
    } else {
      db.prepare(`
        INSERT INTO user_profile (name, experience_level, learning_style, pursued_cert_ids, cert_settings, achievements, onboarded)
        VALUES (?, ?, ?, ?, ?, ?, 1)
      `).run(name, experienceLevel, learningStyle, pursuedCertsStr, certSettingsStr, achievementsStr);
    }
    res.json({ success: true });
  });

  app.put("/api/profile/customization", (req, res) => {
    const { avatar, theme } = req.body;
    try {
      if (avatar) {
        db.prepare("UPDATE user_profile SET avatar = ?").run(avatar);
      }
      if (theme) {
        db.prepare("UPDATE user_profile SET theme = ?").run(theme);
      }
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/points", (req, res) => {
    const { sourceId, amount } = req.body;
    try {
      db.prepare("INSERT INTO point_transactions (source_id, amount) VALUES (?, ?)").run(sourceId, amount);
      db.prepare("UPDATE user_profile SET points = points + ?").run(amount);
      res.json({ success: true, pointsAwarded: amount });
    } catch (error: any) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        res.json({ success: true, alreadyAwarded: true });
      } else {
        res.status(500).json({ error: error.message });
      }
    }
  });

  app.post("/api/study_time", (req, res) => {
    const { seconds } = req.body;
    try {
      db.prepare("UPDATE user_profile SET study_time = study_time + ?").run(seconds);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/shop/purchases", (req, res) => {
    try {
      const rows = db.prepare("SELECT item_type, item_id FROM purchases").all();
      res.json(rows);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/shop/purchase", (req, res) => {
    const { itemType, itemId, cost } = req.body;
    try {
      const profile = db.prepare("SELECT points FROM user_profile LIMIT 1").get() as any;
      if (!profile || profile.points < cost) {
        return res.status(400).json({ error: "Not enough points" });
      }

      db.prepare("INSERT INTO purchases (item_type, item_id) VALUES (?, ?)").run(itemType, itemId);
      db.prepare("UPDATE user_profile SET points = points - ?").run(cost);
      res.json({ success: true });
    } catch (error: any) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        res.status(400).json({ error: "Already purchased" });
      } else {
        res.status(500).json({ error: error.message });
      }
    }
  });

  app.delete("/api/progress", (req, res) => {
    try {
      db.prepare("DELETE FROM progress").run();
      db.prepare("DELETE FROM quiz_scores").run();
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/profile", (req, res) => {
    db.prepare("DELETE FROM user_profile").run();
    db.prepare("DELETE FROM progress").run();
    db.prepare("DELETE FROM quiz_scores").run();
    db.prepare("DELETE FROM point_transactions").run();
    db.prepare("DELETE FROM purchases").run();
    res.json({ success: true });
  });

  // API Routes
  app.get("/api/progress", (req, res) => {
    const { certificationId } = req.query;
    
    if (certificationId) {
      const rows = db.prepare("SELECT chapter_id FROM progress WHERE certification_id = ?").all(certificationId);
      return res.json(rows.map((row: any) => row.chapter_id));
    }

    const rows = db.prepare("SELECT certification_id, chapter_id FROM progress").all();
    // Group by certification_id
    const progressMap = rows.reduce((acc: any, row: any) => {
      if (!acc[row.certification_id]) acc[row.certification_id] = [];
      acc[row.certification_id].push(row.chapter_id);
      return acc;
    }, {});
    res.json(progressMap);
  });

  app.post("/api/progress", (req, res) => {
    const { chapterId, completed, certificationId, isCourseCompleted } = req.body;
    
    if (!certificationId) {
      return res.status(400).json({ error: "No certificationId provided" });
    }

    let pointsAwarded = 0;
    if (completed) {
      const result = db.prepare("INSERT OR IGNORE INTO progress (certification_id, chapter_id) VALUES (?, ?)").run(certificationId, chapterId);
      if (result.changes > 0) {
        pointsAwarded = 50;
        try {
          db.prepare("INSERT INTO point_transactions (source_id, amount) VALUES (?, ?)").run(`chapter_${certificationId}_${chapterId}`, pointsAwarded);
          db.prepare("UPDATE user_profile SET points = points + ?").run(pointsAwarded);
        } catch (e) {
          console.error("Failed to award points:", e);
        }
      }
      
      if (isCourseCompleted) {
        try {
          const bonusResult = db.prepare("INSERT OR IGNORE INTO point_transactions (source_id, amount) VALUES (?, ?)").run(`course_${certificationId}`, 500);
          if (bonusResult.changes > 0) {
            pointsAwarded += 500;
            db.prepare("UPDATE user_profile SET points = points + ?").run(500);
          }
        } catch (e) {
          console.error("Failed to award course completion bonus:", e);
        }
      }
    } else {
      db.prepare("DELETE FROM progress WHERE certification_id = ? AND chapter_id = ?").run(certificationId, chapterId);
    }
    res.json({ success: true, pointsAwarded });
  });

  app.get("/api/scores", (req, res) => {
    const { certificationId } = req.query;

    if (certificationId) {
      const rows = db.prepare("SELECT * FROM quiz_scores WHERE certification_id = ? ORDER BY taken_at DESC").all(certificationId);
      return res.json(rows);
    }

    const rows = db.prepare("SELECT * FROM quiz_scores ORDER BY taken_at DESC").all();
    res.json(rows);
  });

  app.post("/api/scores", (req, res) => {
    const { chapterId, score, total, certificationId } = req.body;

    if (!certificationId) {
      return res.status(400).json({ error: "No certificationId provided" });
    }

    db.prepare("INSERT INTO quiz_scores (certification_id, chapter_id, score, total) VALUES (?, ?, ?, ?)").run(certificationId, chapterId, score, total);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
