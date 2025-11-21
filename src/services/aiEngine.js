// src/services/aiEngine.js
import { CONFIG } from "../config.js";
import { fetchStockData } from "./stockApi.js";
import { buildAnalysisPrompt } from "./prompts.js";
import { logger } from "../utils/logger.js";
import { validators } from "../utils/validators.js";

async function callGroqAI(prompt) {
  // Validate API key exists
  if (!validators.isValidApiKey(CONFIG.GROQ_API_KEY)) {
    throw new Error(
      "Groq API key not configured. Please add it to src/config.js"
    );
  }

  logger.info("Calling Groq API", { model: CONFIG.GROQ_MODEL });

  const res = await fetch(CONFIG.GROQ_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${CONFIG.GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: CONFIG.GROQ_MODEL,
      messages: [
        {
          role: "system",
          content: "You are a cautious, probability-based stock market research analyst. You DO NOT give financial advice."
        },
        {
          role: "user",
          content: prompt
        }
      ]
    })
  });

  if (!res.ok) {
    const txt = await res.text();
    logger.error("Groq API error", {
      status: res.status,
      response: txt
    });
    throw new Error(`Groq error: ${res.status} ${txt}`);
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    logger.error("No content in Groq response", data);
    throw new Error("No content from Groq AI");
  }
  return content;
}

/**
 * Main analysis pipeline:
 * 1) fetchStockData(symbol) → Stock data with indicators
 * 2) buildAnalysisPrompt(data) → AI prompt with context
 * 3) callOpenAI(prompt) → Markdown analysis result
 */
export async function analyzeStock(symbol) {
  try {
    console.log(`[aiEngine] analyzeStock start: ${symbol}`);
    logger.info("Fetching stock data", { symbol });
    const stockData = await fetchStockData(symbol);
    console.log(`[aiEngine] stockData fetched: ${symbol} price=${stockData.price}`);
    logger.info("Stock data fetched", { symbol, price: stockData.price });

    logger.info("Building analysis prompt");
    const analysisPrompt = buildAnalysisPrompt(stockData);

    console.log(`[aiEngine] sending prompt to Groq (${CONFIG.GROQ_MODEL})`);
    logger.info("Requesting AI analysis");
    const markdown = await callGroqAI(analysisPrompt);
    console.log(`[aiEngine] Groq returned analysis for ${symbol}`);

    logger.info("Analysis complete", { symbol });
    return {
      stockData,
      markdown
    };
  } catch (error) {
    console.error(`[aiEngine] Analysis failed for ${symbol}:`, error);
    logger.error("Analysis failed", error);
    throw error;
  }
}
