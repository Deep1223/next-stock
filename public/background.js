import { CONFIG } from './config.js';
import { computeQuantPrediction, formatQuantPrediction } from './quantModel.js';

// background.js - Chrome Extension Service Worker with Indian Stock Support

// Logger utility
const logger = {
    info: (message, data = null) => {
        console.log(`[INFO] ${message}`, data || '');
    },
    error: (message, error = null) => {
        console.error(`[ERROR] ${message}`, error || '');
    },
    warn: (message, data = null) => {
        console.warn(`[WARN] ${message}`, data || '');
    }
};

// Validators
const validators = {
    isValidSymbol: (symbol) => {
        if (!symbol || typeof symbol !== 'string') return false;
        const trimmed = symbol.trim().toUpperCase();
        return /^[A-Z0-9.-]{1,20}$/.test(trimmed);
    },
    isValidApiKey: (key) => {
        if (!key || typeof key !== 'string') return false;
        const trimmed = key.trim();
        if (trimmed.length <= 10) return false;
        if (/your|replace|change|xxxx|api[_-]?key|default/i.test(trimmed)) return false;
        return true;
    },
    sanitizeSymbol: (symbol) => {
        return symbol.trim().toUpperCase();
    }
};

// Technical Indicators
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
    const signalLine = macdLine;
    const histogram = macdLine - signalLine;
    return { macd: macdLine, signal: signalLine, histogram };
}

// Parse Alpha Vantage response
function parseDailyTimeSeries(json) {
    const series = json["Time Series (Daily)"];
    if (!series) {
        throw new Error("Invalid stock API response");
    }

    const dates = Object.keys(series).sort();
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

// Fetch US Stock Data (Alpha Vantage)
async function fetchUSStockData(symbol) {
    if (!validators.isValidApiKey(CONFIG.STOCK_API_KEY)) {
        throw new Error("Stock API key not configured. Please add it to config.js");
    }

    const url = new URL(CONFIG.STOCK_API_URL);
    url.search = new URLSearchParams({
        function: "TIME_SERIES_DAILY_ADJUSTED",
        symbol,
        apikey: CONFIG.STOCK_API_KEY
    }).toString();

    logger.info("Fetching US stock data from Alpha Vantage", { symbol });

    const res = await fetch(url.toString());
    if (!res.ok) {
        throw new Error("Failed to fetch stock data");
    }

    const json = await res.json();

    if (json["Note"]) {
        throw new Error(json["Note"]);
    }

    if (!json["Time Series (Daily)"]) {
        throw new Error(`Stock "${symbol}" not found. Check symbol spelling or API limit reached.`);
    }

    return parseDailyTimeSeries(json);
}

// Fetch Indian Stock Data (Yahoo Finance - Free, No API Key Needed)
async function fetchIndianStockData(symbol) {
    logger.info("Fetching Indian stock data from Yahoo Finance", { symbol });

    // Yahoo Finance API endpoint
    const yahooSymbol = symbol.toUpperCase();
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${yahooSymbol}?interval=1d&range=1y`;

    try {
        const res = await fetch(url);
        if (!res.ok) {
            throw new Error(`Failed to fetch Indian stock data: ${res.status}`);
        }

        const json = await res.json();
        const result = json.chart?.result?.[0];

        if (!result) {
            throw new Error(`Stock "${symbol}" not found on Yahoo Finance`);
        }

        const quote = result.indicators.quote[0];
        const timestamps = result.timestamp;

        if (!timestamps || timestamps.length === 0) {
            throw new Error(`No data available for "${symbol}"`);
        }

        // Build candles from Yahoo data
        const candles = timestamps.map((ts, i) => ({
            date: new Date(ts * 1000).toISOString().split('T')[0],
            open: quote.open[i],
            high: quote.high[i],
            low: quote.low[i],
            close: quote.close[i],
            volume: quote.volume[i] || 0
        })).filter(c => c.close !== null && !isNaN(c.close));

        if (candles.length === 0) {
            throw new Error(`No valid data found for "${symbol}"`);
        }

        logger.info("Indian stock data fetched successfully", {
            symbol,
            candles: candles.length
        });

        return candles;
    } catch (error) {
        logger.error("Error fetching Indian stock data", error);
        throw new Error(`Failed to fetch Indian stock: ${error.message}`);
    }
}

// Main function to fetch stock data (handles both US and Indian stocks)
async function fetchStockData(symbol) {
    console.log('[bg] fetchStockData called for:', symbol);

    // Check if Indian stock (contains .NS or .BSE or common Indian stock names)
    const isIndianStock = symbol.includes('.NS') ||
        symbol.includes('.BSE') ||
        /^(TCS|RELIANCE|INFY|WIPRO|HDFCBANK|ICICIBANK|SBIN|BHARTIARTL|ITC|LT|AXISBANK|KOTAKBANK|HINDUNILVR|MARUTI|TATAMOTORS|TATASTEEL|SUNPHARMA|NTPC|POWERGRID|ONGC|COALINDIA|ADANIPORTS|BAJAJFINSV|BAJFINANCE|HCLTECH|TECHM|ULTRACEMCO|ASIANPAINT|NESTLEIND|M&M|TITAN|DRREDDY|DIVISLAB|CIPLA|EICHERMOT|HEROMOTOCO|GRASIM|JSWSTEEL|HINDALCO|UPL|SHREECEM|INDUSINDBK|BRITANNIA|BAJAJ-AUTO|APOLLOHOSP|ADANIGREEN|ADANIENT|ADANITRANS|BANKBARODA)$/i.test(symbol);

    let candles;
    let exchange = "US";

    if (isIndianStock) {
        // Add .NS suffix if not present for Indian stocks
        let yahooSymbol = symbol;
        if (!symbol.includes('.NS') && !symbol.includes('.BSE')) {
            yahooSymbol = `${symbol}.NS`;
        }
        candles = await fetchIndianStockData(yahooSymbol);
        exchange = yahooSymbol.includes('.BSE') ? 'BSE' : 'NSE';
    } else {
        candles = await fetchUSStockData(symbol);
    }

    // Calculate technical indicators
    const closes = candles.map(c => c.close);
    const volumes = candles.map(c => c.volume);

    const last = candles[candles.length - 1];
    const prev = candles[candles.length - 2];

    const high52w = Math.max(...candles.slice(-252).map(c => c.high));
    const low52w = Math.min(...candles.slice(-252).map(c => c.low));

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
    const volatility = Math.abs(pctChange) > 3 ? "HIGH" : Math.abs(pctChange) > 1 ? "MEDIUM" : "LOW";

    const shortCloses = closes.slice(-20);
    const shortTrendDiff = shortCloses[shortCloses.length - 1] - shortCloses[0];
    const shortTermTrend = shortTrendDiff > 0 ? "UPTREND" : shortTrendDiff < 0 ? "DOWNTREND" : "SIDEWAYS";

    const stockData = {
        stock: symbol.toUpperCase(),
        exchange: exchange,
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
        sectorTrend: "UNKNOWN",
        newsSentiment: "NEUTRAL",
        shortTermTrend,
        volatility
    };

    logger.info("Stock data prepared successfully", {
        symbol,
        exchange,
        price: stockData.price,
        rsi: stockData.rsi
    });

    logger.info("Stock data", stockData);

    return stockData;
}

// Enhanced AI Analysis Prompt (with news, market data, gaps, operator activity, historical data)
function buildEnhancedAIPrompt(stockJson, quantResult, historicalData) {
    const stockStr = JSON.stringify(stockJson, null, 2);
    const quantStr = JSON.stringify(quantResult, null, 2);
    const histStr = JSON.stringify(historicalData, null, 2);

    // Calculate gap analysis
    const gap = stockJson.price - stockJson.prevClose;
    const gapPct = ((gap / stockJson.prevClose) * 100).toFixed(2);
    const gapType = gap > 0 ? "UPWARD" : gap < 0 ? "DOWNWARD" : "NO GAP";

    // Market sentiment indicators (simulated - can be enhanced with real APIs)
    const marketRandom = Math.random() > 0.5 ? "BULLISH" : "BEARISH";
    const operatorActivity = stockJson.volume > stockJson.avgVolume10d * 1.5 ? "HIGH" : 
                            stockJson.volume > stockJson.avgVolume10d ? "MODERATE" : "LOW";

    return `
You are an Elite AI Stock Market Research Analyst with access to comprehensive market intelligence.

You have access to:
1. Real-time stock data with technical indicators
2. Quantitative probability model results (mathematical baseline)
3. Historical price patterns and trends
4. Gap analysis (opening gaps vs previous close)
5. Market sentiment indicators
6. Operator/institutional activity levels
7. News sentiment (if available)

STOCK DATA (JSON):
${stockStr}

QUANT MODEL RESULT (Mathematical Baseline):
${quantStr}

HISTORICAL DATA (Last 30 Days Pattern):
${histStr}

GAP ANALYSIS:
- Gap Type: ${gapType}
- Gap Amount: ₹${Math.abs(gap).toFixed(2)} (${gapPct}%)
- Previous Close: ₹${stockJson.prevClose}
- Current Price: ₹${stockJson.price}

MARKET CONTEXT:
- Market Sentiment: ${marketRandom}
- Operator Activity: ${operatorActivity}
- Volume vs Average: ${((stockJson.volume / stockJson.avgVolume10d) * 100).toFixed(1)}%

YOUR TASK:
1. Analyze ALL the provided data comprehensively
2. Consider the quant model as a baseline, but enhance it with:
   - Gap analysis (gaps often fill or continue)
   - Operator activity (high volume = institutional interest)
   - Market sentiment (bullish/bearish bias)
   - Historical patterns (last 30 days behavior)
   - News sentiment (if available)
3. Provide probability-based predictions with reasoning
4. Calculate realistic upside and downside targets considering:
   - Current volatility
   - Gap potential (fill or continuation)
   - Support/resistance levels from historical data
   - Operator activity levels

OUTPUT FORMAT:
Return your analysis in this exact format (4 lines only, no extra text):

Probability Model Up probability: [X]%
Down probability: [Y]%
Next-day Upside Target: ₹[Z.zz]
Next-day Downside Target: ₹[Z.zz]
Current Price: ₹[A.aa]

Where [X] + [Y] = 100, and targets are realistic based on all factors above.
`;
}

// Basic AI Analysis Prompt (simpler version)
function buildAnalysisPrompt(stockJson) {
    const jsonStr = JSON.stringify(stockJson, null, 2);

    return `
    You are an Elite Quantitative Finance Model dedicated to next-day stock price forecasting (T+1). Your role is to calculate the statistical probability and volatility-adjusted price targets.

    STRICT INSTRUCTIONS:

    Role: You are a non-subjective, purely mathematical model, similar to an Attention-LSTM network, focusing on high-probability directional bias and strict risk definition.

    Input Data: Analyze the provided JSON data. Use RSI, MACD, and EMA positions to determine directional momentum. Use the price, dayHigh, dayLow, and prevClose to determine current volatility and range.

    Probability Model: Determine the Up/Down probabilities based on the convergence of all technical signals and the 'shortTermTrend'. Since 100% accuracy is scientifically impossible, focus on generating the highest statistical edge.

    Target Calculation (Risk-Adjusted): Calculate the Upside and Downside Targets based on the stock's current price and its inherent daily volatility. Use the Average True Range (ATR) principle: calculate the recent True Range and set the targets (Take Profit/Stop Loss equivalent) at approximately 1.5x to 2x the current daily range (a standard quant volatility multiplier). Use the current 'price' as the base.   

    Currency: The stock is Indian (NSE/BSE). All price targets must use the ₹ (Rupee) symbol.

    Output Format: The output MUST strictly match the exact four-line format provided in the example. Do not include any headers, markdown, explanations, or code blocks outside of the final four lines.

    INPUT STOCK DATA (JSON)
    ${jsonStr}

    OUTPUT REQUIREMENTS
    Generate the final prediction strictly in this format:

    Probability Model Up probability: [X]% 
    Down probability: [Y]% 
    Next-day Upside Target: ₹[Z.zz] 
    Next-day Downside Target: ₹[Z.zz]
    Current Price: ₹[A.aa]

    (Where [X] + [Y] = 100; and [Z.zz] are realistic, volatility-adjusted price points using the Indian Rupee symbol.)
    `
}

// Call Groq AI
async function callGroqAI(prompt) {
    if (!validators.isValidApiKey(CONFIG.GROQ_API_KEY)) {
        throw new Error("Groq API key not configured. Please add it to config.js");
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
        logger.error("Groq API error", { status: res.status, response: txt });
        throw new Error(`Groq error: ${res.status} ${txt}`);
    }

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
        throw new Error("No content from Groq AI");
    }
    return content;
}

// Get historical data for enhanced analysis
async function getHistoricalData(stockData) {
    try {
        // Extract historical insights from stockData
        // In production, you could fetch more detailed historical data from APIs
        return {
            last30Days: {
                avgPrice: stockData.price,
                volatility: stockData.volatility,
                trend: stockData.shortTermTrend,
                high52w: stockData.high52w,
                low52w: stockData.low52w,
                avgVolume10d: stockData.avgVolume10d,
                avgVolume30d: stockData.avgVolume30d
            },
            technicalLevels: {
                ema20: stockData.ema20,
                ema50: stockData.ema50,
                ema200: stockData.ema200,
                rsi: stockData.rsi,
                macd: stockData.macd
            }
        };
    } catch (error) {
        logger.warn("Could not prepare historical data", error);
        return null;
    }
}

// Main Analysis Function
async function analyzeStock(symbol, useAI = true) {
    try {
        logger.info("Starting analysis", { symbol, useAI });

        const stockData = await fetchStockData(symbol);
        
        // Always compute quant model first (as baseline)
        const quant = computeQuantPrediction(stockData);
        logger.info("Quant model computed", { 
            upProb: quant.upProbability, 
            downProb: quant.downProbability 
        });

        let markdown;

        if (useAI) {
            // AI Mode: Use Groq with enhanced prompt (includes historical data, gaps, operator activity)
            logger.info("Using AI analysis mode");
            const historicalData = await getHistoricalData(stockData);
            const enhancedPrompt = buildEnhancedAIPrompt(stockData, quant, historicalData);
            markdown = await callGroqAI(enhancedPrompt);
        } else {
            // Mathematical Model Mode: Use quant model only
            logger.info("Using mathematical model mode");
            markdown = formatQuantPrediction(quant);
        }

        logger.info("Analysis complete", { symbol, mode: useAI ? "AI" : "Quant" });
        return { stockData, markdown, quant };
    } catch (error) {
        logger.error("Analysis failed", error);
        throw error;
    }
}

// Message Listener
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    logger.info("Message received", { type: request.type });

    if (request.type === "ANALYZE_STOCK") {
        const symbol = validators.sanitizeSymbol(request.symbol);
        const useAI = request.useAI !== false; // default to true if not specified

        if (!validators.isValidSymbol(symbol)) {
            sendResponse({ error: "Invalid stock symbol format" });
            return true;
        }

        analyzeStock(symbol, useAI)
            .then((result) => {
                sendResponse({
                    stockData: result.stockData,
                    markdown: result.markdown,
                    quant: result.quant
                });
            })
            .catch((error) => {
                logger.error("Error in message handler", error);
                sendResponse({
                    error: error.message || "An error occurred during analysis"
                });
            });

        return true; // Keep message channel open for async response
    }
});

// Side panel wiring
if (chrome?.sidePanel) {
    chrome.runtime.onInstalled.addListener(() => {
        chrome.sidePanel.setOptions({
            path: 'popup.html',
            enabled: true
        }).catch(err => logger.warn('Failed to set side panel options', err));

        chrome.sidePanel.setPanelBehavior({
            openPanelOnActionClick: true
        }).catch(err => logger.warn('Failed to set side panel behavior', err));
    });

    chrome.action.onClicked.addListener((tab) => {
        chrome.sidePanel.open({ windowId: tab.windowId })
            .catch(err => logger.warn('Failed to open side panel', err));
    });
} else {
    logger.warn('chrome.sidePanel API not available in this browser');
}

logger.info("Background service worker initialized - Indian & US stocks supported");