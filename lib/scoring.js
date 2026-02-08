/**
 * YieldMax Portfolio Scoring Engine
 * 
 * Scores each holding on multiple factors to generate rebalance signals.
 * Each factor scores 0-100, weighted into a composite score.
 */

// ============================================================
// NAV HEALTH SCORE (Weight: 25%)
// Measures price erosion over multiple timeframes
// ============================================================
export function calcNavHealthScore(priceHistory) {
  if (!priceHistory || priceHistory.length < 20) return 50;

  const current = priceHistory[priceHistory.length - 1].close;
  const len = priceHistory.length;

  // 1-month lookback (~21 trading days)
  const m1Idx = Math.max(0, len - 21);
  const m1Change = ((current - priceHistory[m1Idx].close) / priceHistory[m1Idx].close) * 100;

  // 3-month lookback (~63 trading days)
  const m3Idx = Math.max(0, len - 63);
  const m3Change = ((current - priceHistory[m3Idx].close) / priceHistory[m3Idx].close) * 100;

  // 6-month lookback (~126 trading days)
  const m6Idx = Math.max(0, len - 126);
  const m6Change = ((current - priceHistory[m6Idx].close) / priceHistory[m6Idx].close) * 100;

  // Weight recent erosion more heavily
  const weightedChange = (m1Change * 0.5) + (m3Change * 0.3) + (m6Change * 0.2);

  // Map to 0-100 scale: +10% = 100, -30% = 0
  const score = Math.max(0, Math.min(100, ((weightedChange + 30) / 40) * 100));
  return Math.round(score);
}

// ============================================================
// DISTRIBUTION TREND SCORE (Weight: 20%)
// Are distributions stable, growing, or declining?
// ============================================================
export function calcDistributionTrendScore(dividends) {
  if (!dividends || dividends.length < 4) return 50;

  // Get last 12 distributions (or all if fewer)
  const recent = dividends.slice(-12);
  if (recent.length < 4) return 50;

  // Split into halves and compare averages
  const mid = Math.floor(recent.length / 2);
  const olderHalf = recent.slice(0, mid);
  const newerHalf = recent.slice(mid);

  const olderAvg = olderHalf.reduce((s, d) => s + d.amount, 0) / olderHalf.length;
  const newerAvg = newerHalf.reduce((s, d) => s + d.amount, 0) / newerHalf.length;

  if (olderAvg === 0) return 50;

  const trendPct = ((newerAvg - olderAvg) / olderAvg) * 100;

  // Positive trend = higher score
  // +20% or more = 100, -50% = 0
  const score = Math.max(0, Math.min(100, ((trendPct + 50) / 70) * 100));
  return Math.round(score);
}

// ============================================================
// TOTAL RETURN SCORE (Weight: 25%)
// Price change + cumulative dividends
// ============================================================
export function calcTotalReturnScore(priceHistory, dividends, costBasis) {
  if (!priceHistory || priceHistory.length < 5) return 50;

  const currentPrice = priceHistory[priceHistory.length - 1].close;

  // Calculate total dividends received
  const totalDivs = dividends ? dividends.reduce((s, d) => s + d.amount, 0) : 0;

  // Use cost basis if provided, otherwise use earliest price
  const entryPrice = costBasis || priceHistory[0].close;

  // Total return = (current price - entry + dividends) / entry
  const totalReturn = ((currentPrice - entryPrice + totalDivs) / entryPrice) * 100;

  // Map: +50% = 100, -40% = 0
  const score = Math.max(0, Math.min(100, ((totalReturn + 40) / 90) * 100));
  return Math.round(score);
}

// ============================================================
// YIELD SUSTAINABILITY SCORE (Weight: 15%)
// Is the yield being funded by excessive NAV erosion?
// ============================================================
export function calcYieldSustainabilityScore(priceHistory, dividends) {
  if (!priceHistory || !dividends || dividends.length < 4 || priceHistory.length < 60) return 50;

  const len = priceHistory.length;
  const currentPrice = priceHistory[len - 1].close;
  const lookbackPrice = priceHistory[Math.max(0, len - 126)].close;

  // Annualized NAV erosion rate
  const priceChange = ((currentPrice - lookbackPrice) / lookbackPrice);
  const periodsPerYear = 252 / Math.min(126, len);
  const annualizedErosion = priceChange * periodsPerYear;

  // Annualized yield from recent distributions
  const recentDivs = dividends.slice(-12);
  const avgDiv = recentDivs.reduce((s, d) => s + d.amount, 0) / recentDivs.length;

  // Estimate distributions per year (weekly = 52, monthly = 12)
  const timeSpanDays = recentDivs.length > 1
    ? (new Date(recentDivs[recentDivs.length - 1].date) - new Date(recentDivs[0].date)) / (1000 * 60 * 60 * 24)
    : 30;
  const divsPerYear = (recentDivs.length / Math.max(timeSpanDays, 1)) * 365;
  const annualYield = (avgDiv * divsPerYear) / currentPrice;

  // If erosion exceeds yield, that's bad
  // Ratio of yield to erosion — higher is better
  const erosionAbs = Math.abs(annualizedErosion);
  if (erosionAbs < 0.01) return 85; // Minimal erosion = good

  const yieldToErosionRatio = annualYield / erosionAbs;

  // Ratio >= 3 = great (100), ratio <= 0.5 = terrible (0)
  const score = Math.max(0, Math.min(100, ((yieldToErosionRatio - 0.5) / 2.5) * 100));
  return Math.round(score);
}

// ============================================================
// VOLATILITY SCORE (Weight: 15%)
// Lower relative volatility = higher score
// ============================================================
export function calcVolatilityScore(priceHistory) {
  if (!priceHistory || priceHistory.length < 20) return 50;

  // Calculate daily returns
  const returns = [];
  for (let i = 1; i < priceHistory.length; i++) {
    const ret = (priceHistory[i].close - priceHistory[i - 1].close) / priceHistory[i - 1].close;
    returns.push(ret);
  }

  // Standard deviation of returns
  const mean = returns.reduce((s, r) => s + r, 0) / returns.length;
  const variance = returns.reduce((s, r) => s + Math.pow(r - mean, 2), 0) / returns.length;
  const dailyVol = Math.sqrt(variance);

  // Annualize
  const annualVol = dailyVol * Math.sqrt(252) * 100;

  // YieldMax ETFs typically range 30-80% annual vol
  // 30% vol = 100, 80% vol = 0
  const score = Math.max(0, Math.min(100, ((80 - annualVol) / 50) * 100));
  return Math.round(score);
}

// ============================================================
// CORRELATION CALCULATION
// ============================================================
export function calcCorrelation(priceHistoryA, priceHistoryB) {
  if (!priceHistoryA || !priceHistoryB) return 0;

  // Align by date
  const datesA = new Map(priceHistoryA.map(p => [p.date, p.close]));
  const commonDates = priceHistoryB
    .filter(p => datesA.has(p.date))
    .map(p => p.date);

  if (commonDates.length < 20) return 0;

  const returnsA = [];
  const returnsB = [];

  for (let i = 1; i < commonDates.length; i++) {
    const prevDate = commonDates[i - 1];
    const currDate = commonDates[i];
    const retA = (datesA.get(currDate) - datesA.get(prevDate)) / datesA.get(prevDate);
    const priceB = priceHistoryB.find(p => p.date === currDate)?.close;
    const prevPriceB = priceHistoryB.find(p => p.date === prevDate)?.close;
    if (priceB && prevPriceB) {
      returnsA.push(retA);
      returnsB.push((priceB - prevPriceB) / prevPriceB);
    }
  }

  if (returnsA.length < 10) return 0;

  const meanA = returnsA.reduce((s, r) => s + r, 0) / returnsA.length;
  const meanB = returnsB.reduce((s, r) => s + r, 0) / returnsB.length;

  let cov = 0, varA = 0, varB = 0;
  for (let i = 0; i < returnsA.length; i++) {
    const dA = returnsA[i] - meanA;
    const dB = returnsB[i] - meanB;
    cov += dA * dB;
    varA += dA * dA;
    varB += dB * dB;
  }

  const denominator = Math.sqrt(varA * varB);
  return denominator === 0 ? 0 : Math.round((cov / denominator) * 100) / 100;
}

// ============================================================
// COMPOSITE SCORE & SIGNAL
// ============================================================
const WEIGHTS = {
  navHealth: 0.25,
  totalReturn: 0.25,
  distributionTrend: 0.20,
  yieldSustainability: 0.15,
  volatility: 0.15,
};

export function calcCompositeScore(scores) {
  const composite =
    (scores.navHealth * WEIGHTS.navHealth) +
    (scores.totalReturn * WEIGHTS.totalReturn) +
    (scores.distributionTrend * WEIGHTS.distributionTrend) +
    (scores.yieldSustainability * WEIGHTS.yieldSustainability) +
    (scores.volatility * WEIGHTS.volatility);

  return Math.round(composite);
}

export function getSignal(compositeScore) {
  if (compositeScore >= 70) return { signal: 'STRONG', label: 'Hold / Add', color: 'signal-strong' };
  if (compositeScore >= 50) return { signal: 'HOLD', label: 'Hold', color: 'signal-hold' };
  if (compositeScore >= 30) return { signal: 'TRIM', label: 'Trim Position', color: 'signal-trim' };
  return { signal: 'EXIT', label: 'Consider Exiting', color: 'signal-exit' };
}

export function getRebalanceSuggestion(holdings) {
  const suggestions = [];
  const totalValue = holdings.reduce((s, h) => s + (h.currentPrice * h.shares), 0);

  for (const h of holdings) {
    const currentWeight = (h.currentPrice * h.shares) / totalValue;
    const { signal } = getSignal(h.compositeScore);

    if (signal === 'EXIT') {
      suggestions.push({
        ticker: h.ticker,
        action: 'SELL',
        reason: `Low composite score (${h.compositeScore}). NAV erosion outpacing income.`,
        urgency: 'high',
      });
    } else if (signal === 'TRIM' && currentWeight > 0.15) {
      suggestions.push({
        ticker: h.ticker,
        action: 'TRIM',
        reason: `Below-average score (${h.compositeScore}) with ${(currentWeight * 100).toFixed(1)}% portfolio weight.`,
        urgency: 'medium',
      });
    } else if (signal === 'STRONG' && currentWeight < 0.08) {
      suggestions.push({
        ticker: h.ticker,
        action: 'ADD',
        reason: `Strong score (${h.compositeScore}) but only ${(currentWeight * 100).toFixed(1)}% of portfolio.`,
        urgency: 'low',
      });
    }
  }

  // Check for high correlation pairs
  return suggestions;
}
