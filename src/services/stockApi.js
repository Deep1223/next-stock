// src/services/stockApi.js
import { CONFIG } from "../config.js";
import { logger } from "../utils/logger.js";
import { validators } from "../utils/validators.js";

function parseDailyTimeSeries(json) {
  const series = json["Time Series (Daily)"];
  if (!series) {
    logger.error("Invalid stock API response - no Time Series data");
    throw new Error("Invalid stock API response");
  }

  const dates = Object.keys(series).sort(); // ascending
  const candles = dates.map((d) => ({
    date: d,
    open: parseFloat(series[d]["1. open"]),
    high: parseFloat(series[d]["2. high"]),
    low: parseFloat(series[d]["3. low"]),
    close: parseFloat(series[d]["4. close"]),
    volume: parseInt(series[d]["6. volume"] || series[d]["5. volume"], 10)
  }));

  return candles;
}

function calculateRSI(closes, period = 14) {
  if (closes.length < period + 1) return null;

  let gains = 0;
  let losses = 0;

  for (let i = closes.length - period; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff > 0) gains += diff;
    else losses -= diff;
  }

  if (losses === 0) return 100;
  const rs = gains / losses;
  return 100 - 100 / (1 + rs);
}

function calculateEMA(values, period) {
  if (!values.length) return null;
  const k = 2 / (period + 1);
  let ema = values[0];

  for (let i = 1; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k);
  }
  return ema;
}

function calculateMACD(closes) {
  if (closes.length < 26) {
    return { macd: null, signal: null, histogram: null };
  }

  const ema12 = calculateEMA(closes.slice(-60), 12);
  const ema26 = calculateEMA(closes.slice(-60), 26);
  if (ema12 == null || ema26 == null) {
    return { macd: null, signal: null, histogram: null };
  }

  const macdLine = ema12 - ema26;
  // simple signal approximation
  const signalLine = macdLine; // for simplicity (you can improve later)
  const histogram = macdLine - signalLine;
  return { macd: macdLine, signal: signalLine, histogram };
}

export async function fetchStockData(symbol) {
  console.log(`[stockApi] fetchStockData called for: ${symbol}`);
  // Validate API key
  if (!validators.isValidApiKey(CONFIG.STOCK_API_KEY)) {
    console.error('[stockApi] Alpha Vantage API key not configured or looks invalid');
    logger.error("Alpha Vantage API key not configured");
    throw new Error(
      "Stock API key not configured. Please add it to src/config.js"
    );
  }

  const url = new URL(CONFIG.STOCK_API_URL);
  url.search = new URLSearchParams({
    function: "TIME_SERIES_DAILY_ADJUSTED",
    symbol,
    apikey: CONFIG.STOCK_API_KEY
  }).toString();

  logger.info("Fetching stock data from Alpha Vantage", { symbol });

  const res = await fetch(url.toString());
  if (!res.ok) {
    logger.error("Stock API request failed", { status: res.status });
    throw new Error("Failed to fetch stock data");
  }

  const json = await res.json();

  // Check for API rate limit or other errors
  if (json["Note"]) {
    logger.warn("Stock API note", { note: json["Note"] });
    throw new Error(json["Note"]);
  }

  if (!json["Time Series (Daily)"]) {
    logger.error("Stock not found or API error", { symbol, json });
    throw new Error(
      `Stock "${symbol}" not found. Check symbol spelling or API limit reached.`
    );
  }

  try {
    const candles = parseDailyTimeSeries(json);
    const closes = candles.map((c) => c.close);
    const volumes = candles.map((c) => c.volume);

    const last = candles[candles.length - 1];
    const prev = candles[candles.length - 2];

    const high52w = Math.max(...candles.slice(-252).map((c) => c.high)); // approx 1Y
    const low52w = Math.min(...candles.slice(-252).map((c) => c.low));

    const volume10 = volumes.slice(-10);
    const volume30 = volumes.slice(-30);
    const avgVolume10d = volume10.reduce((a, b) => a + b, 0) / (volume10.length || 1);
    const avgVolume30d = volume30.reduce((a, b) => a + b, 0) / (volume30.length || 1);

    const rsi = calculateRSI(closes);
    const ema20 = calculateEMA(closes.slice(-60), 20);
    const ema50 = calculateEMA(closes.slice(-100), 50);
    const ema200 = calculateEMA(closes, 200);
    const macd = calculateMACD(closes);

    const priceChange = last.close - prev.close;
    const pctChange = (priceChange / prev.close) * 100;
    const volatility =
      Math.abs(pctChange) > 3 ? "HIGH" : Math.abs(pctChange) > 1 ? "MEDIUM" : "LOW";

    // Short-term trend approx: last 20 closes
    const shortCloses = closes.slice(-20);
    const shortTrendDiff = shortCloses[shortCloses.length - 1] - shortCloses[0];
    const shortTermTrend =
      shortTrendDiff > 0 ? "UPTREND" : shortTrendDiff < 0 ? "DOWNTREND" : "SIDEWAYS";

    const stockData = {
      stock: symbol.toUpperCase(),
      exchange: "UNKNOWN", // you can map NSE/BSE later or use India-specific API
      price: last.close,
      dayHigh: last.high,
      dayLow: last.low,
      prevClose: prev.close,
      high52w,
      low52w,
      volume: last.volume,
      avgVolume10d,
      avgVolume30d,
      rsi: rsi ? Number(rsi.toFixed(2)) : null,
      macd: {
        macd: macd.macd ? Number(macd.macd.toFixed(4)) : null,
        signal: macd.signal ? Number(macd.signal.toFixed(4)) : null,
        histogram: macd.histogram ? Number(macd.histogram.toFixed(4)) : null
      },
      ema20: ema20 ? Number(ema20.toFixed(2)) : null,
      ema50: ema50 ? Number(ema50.toFixed(2)) : null,
      ema200: ema200 ? Number(ema200.toFixed(2)) : null,
      sectorTrend: "UNKNOWN", // can be improved with another API
      newsSentiment: "NEUTRAL", // placeholder – you can add real news API
      shortTermTrend,
      volatility
    };

    logger.info("Stock data prepared successfully", {
      symbol,
      price: stockData.price,
      rsi: stockData.rsi
    });

    return stockData;
  } catch (error) {
    logger.error("Error processing stock data", error);
    throw error;
  }
}
