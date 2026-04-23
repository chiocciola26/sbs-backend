import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import fs from "fs";

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

let data = [];

try {
  const raw = fs.readFileSync("./data.json", "utf-8");
  data = JSON.parse(raw);
  console.log("Dataset caricato:", data.length);
} catch (e) {
  console.error("Errore data.json", e);
}

app.get("/", (req, res) => {
  res.send("SBS AI backend OK");
});

app.post("/chat", async (req, res) => {
  try {
    const query = (req.body.query || "").toLowerCase();

    const top = data
      .map(e => {
        let score = 0;
        if (e.question.toLowerCase().includes(query)) score += 5;
        if (e.answer.toLowerCase().includes(query)) score += 3;
        return { ...e, score };
      })
      .sort((a,b) => b.score - a.score)
      .slice(0,5);

    const context = top.map(e => `Q: ${e.question}\nA: ${e.answer}`).join("\n\n");

    const r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "Rispondi usando SOLO le SBS fornite." },
          { role: "user", content: `Domanda: ${query}\n\nContesto:\n${context}` }
        ]
      })
    });

    const json = await r.json();

    res.json({
      answer: json.choices?.[0]?.message?.content || "Nessuna risposta"
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Errore server" });
  }
});

app.listen(PORT, () => {
  console.log("Server attivo su porta", PORT);
});
