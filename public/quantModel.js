// ================== QUANT MODEL ==================

// Helper: clamp value between min and max
function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

// Map RSI (0–100) -> [-1, 1]
function getRsiScore(rsi) {
    if (rsi == null || isNaN(rsi)) return 0;
    if (rsi >= 70) return 0.8;
    if (rsi >= 60) return 0.6;
    if (rsi >= 55) return 0.3;
    if (rsi <= 30) return -0.8;
    if (rsi <= 40) return -0.6;
    if (rsi < 45)  return -0.3;
    // 45–55 = neutral
    return 0;
}

// EMA trend score: [-1, 1]
function getTrendScore(stock) {
    const { price, ema20, ema50, ema200, shortTermTrend } = stock;
    let score = 0;
    if (price && ema20) score += (price > ema20) ? 0.5 : -0.5;
    if (ema20 && ema50) score += (ema20 > ema50) ? 0.3 : -0.3;
    if (ema50 && ema200) score += (ema50 > ema200) ? 0.2 : -0.2;
    if (shortTermTrend === "UPTREND") score += 0.2;
    if (shortTermTrend === "DOWNTREND") score -= 0.2;
    return clamp(score, -1, 1);
}

// MACD score: [-1, 1]
function getMacdScore(macd) {
    if (!macd || macd.macd == null || macd.histogram == null) return 0;
    const { macd: m, histogram: h } = macd;
    if (m > 0 && h > 0) return 0.7;
    if (m > 0 && h <= 0) return 0.2;
    if (m < 0 && h < 0) return -0.7;
    if (m < 0 && h >= 0) return -0.2;
    return 0;
}

// Volume score: [-1, 1]
function getVolumeScore(stock) {
    const { avgVolume10d, avgVolume30d, price, prevClose } = stock;
    if (!avgVolume10d || !avgVolume30d || !prevClose || !price) return 0;
    const volRatio = avgVolume10d / avgVolume30d;
    const pctChange = ((price - prevClose) / prevClose) * 100;
    // Strong volume + up move => bullish
    if (volRatio > 1.3 && pctChange > 0.8) return 0.6;
    if (volRatio > 1.1 && pctChange > 0.3) return 0.3;
    // Strong volume + down move => bearish
    if (volRatio > 1.3 && pctChange < -0.8) return -0.6;
    if (volRatio > 1.1 && pctChange < -0.3) return -0.3;
    return 0;
}

// News sentiment score (if future me add karoge)
function getNewsScore(newsSentiment) {
    if (!newsSentiment) return 0;
    const s = newsSentiment.toUpperCase();
    if (s === "BULLISH") return 0.4;
    if (s === "BEARISH") return -0.4;
    return 0; // NEUTRAL / UNKNOWN
}

// MAIN: Quant model -> probabilities + targets
export function computeQuantPrediction(stock) {
    const {
        price,
        dayHigh,
        dayLow,
        prevClose,
        rsi,
        macd,
        newsSentiment
    } = stock;

    if (!price || !dayHigh || !dayLow || !prevClose) {
        throw new Error("Insufficient data for quant prediction");
    }

    // ---- 1) Directional Score (−1 to +1) ----
    const trendScore   = getTrendScore(stock);          // EMA + trend
    const rsiScore     = getRsiScore(rsi);              // Momentum
    const macdScore    = getMacdScore(macd);            // Momentum + crossover
    const volumeScore  = getVolumeScore(stock);         // Volume confirmation
    const newsScore    = getNewsScore(newsSentiment);   // Optional

    // Weighted sum
    let rawScore =
        0.35 * trendScore +
        0.25 * rsiScore +
        0.20 * macdScore +
        0.10 * volumeScore +
        0.10 * newsScore;

    // Volatility dampener: very high volatility → less confidence
    const dailyRangePct = Math.abs(dayHigh - dayLow) / price; // e.g. 0.02 = 2%
    const volDamp = clamp(1 - (dailyRangePct / 0.10), 0.4, 1); // 0–10% range normal
    rawScore *= volDamp;

    // Clamp final directional score
    rawScore = clamp(rawScore, -1, 1);

    // Convert to probability: keep it in [10%, 90%]
    let probUp = 0.5 + 0.4 * rawScore;   // -1 → 0.1, +1 → 0.9
    probUp = clamp(probUp, 0.1, 0.9);
    const probDown = 1 - probUp;

    // ---- 2) Volatility-based Targets (ATR style) ----
    const dailyMovePct = Math.abs(price - prevClose) / prevClose; // gap + move
    const baseRangePct = Math.max(dailyRangePct, dailyMovePct, 0.01); // min 1%

    // Higher confidence => slightly larger upside target, tighter downside
    const upMultiplier   = 1.2 + (probUp   - 0.5); // 0.7–1.6 approx
    const downMultiplier = 1.2 + (probDown - 0.5);

    const upsideTarget   = price * (1 + baseRangePct * upMultiplier);
    const downsideTarget = price * (1 - baseRangePct * downMultiplier);

    return {
        upProbability:   Number((probUp * 100).toFixed(2)),
        downProbability: Number((probDown * 100).toFixed(2)),
        upsideTarget:    Number(upsideTarget.toFixed(2)),
        downsideTarget:  Number(downsideTarget.toFixed(2)),
        debug: {
            trendScore,
            rsiScore,
            macdScore,
            volumeScore,
            newsScore,
            rawScore,
            dailyRangePct,
            baseRangePct
        }
    };
}

// Format quant prediction as markdown for display
export function formatQuantPrediction(quant) {
    return `Probability Model Up probability: ${quant.upProbability}%
Down probability: ${quant.downProbability}%
Next-day Upside Target: ₹${quant.upsideTarget}
Next-day Downside Target: ₹${quant.downsideTarget}`;
}

