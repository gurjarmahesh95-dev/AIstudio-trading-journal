import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route for Gemini analysis
  app.post("/api/analyze-journal", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error: "GEMINI_API_KEY is not configured on the server. Please add it to your secrets.",
        });
      }

      const { userProfile, trades, strategies } = req.body;

      const ai = new GoogleGenAI({ 
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build"
          }
        }
      });

      const prompt = `
You are an expert high-performance trading coach and risk manager analyzing a trader's journal.
Analyze his recent trading activity, strategies, emotional patterns, and execution, then provide constructive and actionable feedback.

Trader Profile:
- Email/Name: ${userProfile?.displayName || userProfile?.name || 'Anonymous User'}
- Preferred Trading Styles: ${userProfile?.styles?.join(", ") || "General"}
- Strategies Loaded: ${JSON.stringify(strategies || [])}
- Risk Metric Preferences: ${userProfile?.stylePreferences || "Not specified"}

Recent Trade Logs (Last 50 trades):
${JSON.stringify(trades || [])}

Provide your feedback in well-formatted Markdown with the following sections formatted exactly as requested:
1. **Coach Evaluation Summary**: A high-level, motivating, and professional assessment of their trading performance. Give a grade (e.g., A-, B+) based on the trades and adherence to risk management.
2. **Key Metric Breakdown**: Explain their Win-rate, Average Win vs. Average Loss, ROI, and how their emotions impacted performance.
3. **Emotional Blind-spots**: Highlight how specific emotional states (e.g., Fearful, Greedy, Stressed) are correlating with their losses or wins. Look for specific examples in the trade logs.
4. **Strategy Side-by-Side Performance**: Evaluate which of their created strategies are working best and which ones are underperforming or being executed poorly.
5. **3 Concrete Actionable Improvements**: Provide exactly 3 short, bulleted, clear structural improvements they should adopt immediately to increase their profitability and emotional control.

Keep the tone expert, objective, encouraging, and visually rich. Use bold highlights, neat lists, blockquotes, and tables where applicable. Provide highly detailed and insightful suggestions suited for institutional-level trading.
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      const feedback = response.text || "No response generated from AI.";
      res.json({ feedback });
    } catch (err: any) {
      console.error("Error in AI analysis:", err);
      res.status(500).json({ error: err?.message || "An error occurred during Gemini AI analysis." });
    }
  });

  // Serve static assets in production, setup Vite middleware in development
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
    console.log(`[Trading Journal Server] running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
