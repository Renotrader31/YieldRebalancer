import {
  calcNavHealthScore,
  calcDistributionTrendScore,
  calcTotalReturnScore,
  calcYieldSustainabilityScore,
  calcVolatilityScore,
  calcCorrelation,
  calcCompositeScore,
  getSignal,
} from '@/lib/scoring';

// ============================================================
// Yahoo Finance direct API fetcher (no npm package needed)
// ============================================================
async function fetchYahooChart(symbol, months = 8) {
  const end = Math.floor(Date.now() / 1000);
  const start = end - (months * 30 * 24 * 60 * 60);

  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?period1=${start}&period2=${end}&interval=1d&events=div`;

  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    },
  });

  if (!res.ok) {
    throw new Error(`Yahoo Finance returned ${res.status} for ${symbol}`);
  }

  const data = await res.json();
  const result = data?.chart?.result?.[0];

  if (!result) {
    throw new Error(`No data found for ${symbol}`);
  }

  const timestamps = result.timestamp || [];
  const quotes = result.indicators?.quote?.[0] || {};
  const meta = result.meta || {};

  // Build price history
  const priceHistory = timestamps
    .map((ts, i) => ({
      date: new Date(ts * 1000).toISOString().split('T')[0],
      close: quotes.close?.[i],
      volume: quotes.volume?.[i],
    }))
    .filter(p => p.close != null);

  // Build dividend history
  const divEvents = result.events?.dividends || {};
  const dividends = Object.values(divEvents)
    .map(d => ({
      date: new Date(d.date * 1000).toISOString().split('T')[0],
      amount: d.amount,
    }))
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  return {
    priceHistory,
    dividends,
    currentPrice: meta.regularMarketPrice || (priceHistory.length > 0 ? priceHistory[priceHistory.length - 1].close : 0),
    shortName: meta.shortName || meta.symbol || symbol,
  };
}

// ============================================================
// API Route Handler
// ============================================================
export async function POST(request) {
  try {
    const { holdings } = await request.json();

    if (!holdings || !Array.isArray(holdings) || holdings.length === 0) {
      return Response.json({ error: 'Please provide at least one holding.' }, { status: 400 });
    }

    const results = [];
    const priceHistories = {};

    for (const holding of holdings) {
      const { ticker, shares, costBasis } = holding;
      const symbol = ticker.toUpperCase().trim();

      try {
        const { priceHistory, dividends, currentPrice, shortName } = await fetchYahooChart(symbol);

        priceHistories[symbol] = priceHistory;

        // Calculate all scores
        const scores = {
          navHealth: calcNavHealthScore(priceHistory),
          distributionTrend: calcDistributionTrendScore(dividends),
          totalReturn: calcTotalReturnScore(priceHistory, dividends, costBasis),
          yieldSustainability: calcYieldSustainabilityScore(priceHistory, dividends),
          volatility: calcVolatilityScore(priceHistory),
        };

        const compositeScore = calcCompositeScore(scores);
        const signalData = getSignal(compositeScore);

        // Calculate display metrics
        const totalDividends = dividends.reduce((s, d) => s + d.amount, 0);
        const annualizedYield = currentPrice > 0 && dividends.length > 1
          ? (() => {
              const daySpan = (new Date(dividends[dividends.length - 1]?.date) - new Date(dividends[0]?.date)) / (1000 * 60 * 60 * 24);
              return daySpan > 0 ? ((totalDividends / daySpan) * 365 / currentPrice * 100) : 0;
            })()
          : 0;

        const len = priceHistory.length;
        const m1Change = len > 21
          ? ((currentPrice - priceHistory[Math.max(0, len - 21)].close) / priceHistory[Math.max(0, len - 21)].close) * 100
          : 0;

        const m3Change = len > 63
          ? ((currentPrice - priceHistory[Math.max(0, len - 63)].close) / priceHistory[Math.max(0, len - 63)].close) * 100
          : 0;

        results.push({
          ticker: symbol,
          shares: shares || 0,
          costBasis: costBasis || null,
          currentPrice: Math.round(currentPrice * 100) / 100,
          marketValue: Math.round(currentPrice * (shares || 0) * 100) / 100,
          scores,
          compositeScore,
          signal: signalData,
          metrics: {
            annualizedYield: Math.round(annualizedYield * 10) / 10,
            m1Change: Math.round(m1Change * 10) / 10,
            m3Change: Math.round(m3Change * 10) / 10,
            totalDivsCollected: Math.round(totalDividends * (shares || 0) * 100) / 100,
            recentDiv: dividends.length > 0 ? dividends[dividends.length - 1].amount : 0,
            divCount: dividends.length,
            name: shortName,
          },
        });
      } catch (tickerErr) {
        console.error(`Error fetching ${symbol}:`, tickerErr.message);
        results.push({
          ticker: symbol,
          error: `Failed to fetch data: ${tickerErr.message}`,
          shares: shares || 0,
        });
      }
    }

    // Calculate correlation matrix
    const tickers = results.filter(r => !r.error).map(r => r.ticker);
    const correlationMatrix = {};

    for (let i = 0; i < tickers.length; i++) {
      correlationMatrix[tickers[i]] = {};
      for (let j = 0; j < tickers.length; j++) {
        if (i === j) {
          correlationMatrix[tickers[i]][tickers[j]] = 1.0;
        } else if (j < i) {
          correlationMatrix[tickers[i]][tickers[j]] = correlationMatrix[tickers[j]][tickers[i]];
        } else {
          correlationMatrix[tickers[i]][tickers[j]] = calcCorrelation(
            priceHistories[tickers[i]],
            priceHistories[tickers[j]]
          );
        }
      }
    }

    // Generate high-correlation warnings
    const corrWarnings = [];
    for (let i = 0; i < tickers.length; i++) {
      for (let j = i + 1; j < tickers.length; j++) {
        const corr = correlationMatrix[tickers[i]][tickers[j]];
        if (corr > 0.75) {
          corrWarnings.push({
            pair: [tickers[i], tickers[j]],
            correlation: corr,
            warning: `High correlation (${corr.toFixed(2)}) — consider reducing overlap.`,
          });
        }
      }
    }

    return Response.json({
      results,
      correlationMatrix,
      corrWarnings,
      scannedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Scanner error:', err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
