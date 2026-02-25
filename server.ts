import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("eac_pay.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT,
    email TEXT UNIQUE,
    phone TEXT,
    country TEXT,
    currency TEXT,
    balance REAL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS savings_goals (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    title TEXT,
    target_amount REAL,
    current_amount REAL DEFAULT 0,
    deadline TEXT,
    category TEXT,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    amount REAL,
    currency TEXT,
    type TEXT, -- 'deposit', 'withdrawal', 'transfer', 'savings'
    status TEXT, -- 'pending', 'completed', 'failed'
    description TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS chat_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT,
    role TEXT,
    content TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

// Seed initial data if empty
const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get() as { count: number };
if (userCount.count === 0) {
  const userId = "user_123";
  // Create a user without a wallet initially to test the setup flow
  db.prepare("INSERT INTO users (id, name, email, phone, country, currency, balance) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(userId, "John Doe", "john@example.com", "+254712345678", null, null, 0);
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // API Routes
  app.get("/api/user/:id", (req, res) => {
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user);
  });

  app.post("/api/user/setup-wallet", (req, res) => {
    const { userId, country, currency } = req.body;
    db.prepare("UPDATE users SET country = ?, currency = ?, balance = 5000 WHERE id = ?").run(country, currency, userId);
    
    // Add a welcome transaction
    db.prepare("INSERT INTO transactions (id, user_id, amount, currency, type, status, description) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .run(Math.random().toString(36).substr(2, 9), userId, 5000, currency, 'deposit', 'completed', 'Welcome Bonus');

    res.json({ success: true });
  });

  app.get("/api/savings/:userId", (req, res) => {
    const goals = db.prepare("SELECT * FROM savings_goals WHERE user_id = ?").all(req.params.userId);
    res.json(goals);
  });

  app.get("/api/transactions/:userId", (req, res) => {
    const txs = db.prepare("SELECT * FROM transactions WHERE user_id = ? ORDER BY timestamp DESC LIMIT 20").all(req.params.userId);
    res.json(txs);
  });

  app.post("/api/savings/add", (req, res) => {
    const { goalId, userId, amount } = req.body;
    db.transaction(() => {
      db.prepare("UPDATE savings_goals SET current_amount = current_amount + ? WHERE id = ?").run(amount, goalId);
      db.prepare("UPDATE users SET balance = balance - ? WHERE id = ?").run(amount, userId);
      db.prepare("INSERT INTO transactions (id, user_id, amount, currency, type, status, description) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .run(Math.random().toString(36).substr(2, 9), userId, -amount, "KES", "savings", "completed", "Contribution to savings goal");
    })();
    res.json({ success: true });
  });

  app.post("/api/transfer", (req, res) => {
    const { userId, amount, recipientPhone, recipientCountry } = req.body;
    // Mock transfer logic
    db.transaction(() => {
      db.prepare("UPDATE users SET balance = balance - ? WHERE id = ?").run(amount, userId);
      db.prepare("INSERT INTO transactions (id, user_id, amount, currency, type, status, description) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .run(Math.random().toString(36).substr(2, 9), userId, -amount, "KES", "transfer", "completed", `Transfer to ${recipientPhone} (${recipientCountry})`);
    })();
    res.json({ success: true });
  });

  app.get("/api/chat/:userId", (req, res) => {
    const history = db.prepare("SELECT * FROM chat_history WHERE user_id = ? ORDER BY timestamp ASC").all(req.params.userId);
    res.json(history);
  });

  app.post("/api/chat/save", (req, res) => {
    const { userId, role, content } = req.body;
    db.prepare("INSERT INTO chat_history (user_id, role, content) VALUES (?, ?, ?)").run(userId, role, content);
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
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
