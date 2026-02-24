require("dotenv").config();
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const db = require("./db");
const buildPrompt = require("./promptBuilder");
const getReply = require("./llmService");

const app = express();
app.use(cors());
app.use(express.json());

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: "Too many requests" }
});
app.use(limiter);

app.post("/api/chat", (req, res) => {
  const { sessionId, message } = req.body;

  if (!sessionId || !message) {
    return res.status(400).json({ error: "Missing sessionId or message" });
  }

  db.run(`INSERT OR IGNORE INTO sessions(id) VALUES(?)`, [sessionId]);

  db.run(
    `INSERT INTO messages(session_id, role, content) VALUES(?,?,?)`,
    [sessionId, "user", message]
  );

  db.all(
    `SELECT role, content FROM messages
     WHERE session_id = ?
     ORDER BY created_at DESC
     LIMIT 10`,
    [sessionId],
    async (err, rows) => {
      if (err) return res.status(500).json({ error: "DB error" });

      const history = rows.reverse();

      try {
        const prompt = buildPrompt(history, message);
        const { reply, tokensUsed } = await getReply(prompt);

        db.run(
          `INSERT INTO messages(session_id, role, content) VALUES(?,?,?)`,
          [sessionId, "assistant", reply]
        );

        res.json({ reply, tokensUsed });
      } catch (err) {
        res.status(500).json({ error: "LLM error" });
      }
    }
  );
});

app.get("/api/conversations/:sessionId", (req, res) => {
  db.all(
    `SELECT role, content, created_at
     FROM messages
     WHERE session_id = ?
     ORDER BY created_at ASC`,
    [req.params.sessionId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: "DB error" });
      res.json(rows);
    }
  );
});

app.get("/api/sessions", (req, res) => {
  db.all(
    `SELECT id, updated_at FROM sessions ORDER BY updated_at DESC`,
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ error: "DB error" });
      res.json(rows);
    }
  );
});

app.listen(process.env.PORT || 5000, () =>
  console.log("Server running on port 5000")
);