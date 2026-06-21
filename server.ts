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

  // API Route to fetch Current Market Price (CMP) for multiple symbols
  app.get("/api/cmp", async (req, res) => {
    const symbolsQuery = req.query.symbols as string;
    if (!symbolsQuery) {
      return res.status(400).json({ error: "Missing 'symbols' query parameter." });
    }

    try {
      const parsedSymbols = symbolsQuery.split(",").map(sym => {
        const trimmed = sym.trim();
        return trimmed.includes(".") ? trimmed : `${trimmed}.NS`;
      });
      const queryStr = parsedSymbols.join(",");

      const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(queryStr)}`;
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
        }
      });

      if (!response.ok) {
        throw new Error(`Yahoo Finance API responded with status ${response.status}`);
      }

      const data: any = await response.json();
      const quotes = data?.quoteResponse?.result || [];

      const result = quotes.reduce((acc: any, cur: any) => {
        const fullSymbol = cur.symbol.toUpperCase();
        const clientObj = {
          price: cur.regularMarketPrice || null,
          change: cur.regularMarketChange || 0,
          changePercent: cur.regularMarketChangePercent || 0,
          currency: cur.currency || "INR",
          displayName: cur.shortName || cur.displayName || cur.longName || cur.symbol
        };

        acc[fullSymbol] = clientObj;

        // Also map to original without suffix so frontend lookup with original symbol works perfectly
        if (fullSymbol.endsWith(".NS")) {
          acc[fullSymbol.slice(0, -3)] = clientObj;
        } else if (fullSymbol.endsWith(".BO")) {
          acc[fullSymbol.slice(0, -3)] = clientObj;
        }

        return acc;
      }, {});

      res.json(result);
    } catch (err: any) {
      console.error("Error fetching CMP quotes:", err);
      res.status(500).json({ error: err.message || "Failed to fetch quotes" });
    }
  });

  // API Route for autocomplete symbol searching
  app.get("/api/cmp-search", async (req, res) => {
    const q = req.query.q as string;
    if (!q) {
      return res.status(400).json({ error: "Missing query parameter 'q'." });
    }

    try {
      const url = `https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}`;
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
        }
      });

      if (!response.ok) {
        throw new Error(`Yahoo Search API responded with status ${response.status}`);
      }

      const data: any = await response.json();
      const rawSuggestions = data?.quotes || [];
      const suggestions = rawSuggestions
        .filter((quote: any) => {
          const exch = (quote.exchDisp || quote.exchange || "").toUpperCase();
          const symbol = (quote.symbol || "").toUpperCase();
          return exch.includes("NSE") || exch.includes("BSE") || symbol.endsWith(".NS") || symbol.endsWith(".BO");
        })
        .map((quote: any) => ({
          symbol: quote.symbol,
          name: quote.shortname || quote.longname || quote.symbol,
          exch: quote.exchDisp || quote.exchange,
          type: quote.quoteType
        }));

      res.json(suggestions);
    } catch (err: any) {
      console.error("Error searching symbols:", err);
      res.status(500).json({ error: err.message || "Failed to search symbols" });
    }
  });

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
        model: "gemini-2.0-flash",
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
