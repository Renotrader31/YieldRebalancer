'use client';

import { useState, useCallback } from 'react';

// ============================================================
// PRESETS - Common YieldMax weekly payers
// ============================================================
const PRESETS = {
  'Weekly Payers': ['YMAX', 'YMAG', 'ULTY', 'LFGY', 'GPTY', 'SDTY', 'QDTY', 'RDTY', 'CHPY'],
  'Mag 7 Income': ['NVDY', 'TSLY', 'MSTY', 'CONY', 'AMZY', 'GOOY', 'APLY'],
  'High Yield Mix': ['MSTY', 'CONY', 'TSLY', 'NVDY', 'PLTY', 'NFLY', 'FBY'],
};

// ============================================================
// SCORE BAR COMPONENT
// ============================================================
function ScoreBar({ label, score, maxWidth = 100 }) {
  const pct = (score / maxWidth) * 100;
  const color =
    score >= 70 ? 'bg-green-500' :
    score >= 50 ? 'bg-yellow-500' :
    score >= 30 ? 'bg-orange-500' :
    'bg-red-500';

  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-28 text-[var(--text-secondary)] font-mono text-xs shrink-0">{label}</span>
      <div className="flex-1 h-2 rounded-full bg-[var(--border-default)] overflow-hidden">
        <div className={`h-full rounded-full score-bar ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="font-mono text-xs w-8 text-right" style={{
        color: score >= 70 ? 'var(--signal-strong)' : score >= 50 ? 'var(--signal-hold)' : score >= 30 ? 'var(--signal-trim)' : 'var(--signal-exit)'
      }}>
        {score}
      </span>
    </div>
  );
}

// ============================================================
// SIGNAL BADGE
// ============================================================
function SignalBadge({ signal }) {
  const config = {
    STRONG: { bg: 'bg-green-500/15', text: 'text-green-400', border: 'border-green-500/30', glow: 'glow-strong' },
    HOLD: { bg: 'bg-yellow-500/15', text: 'text-yellow-400', border: 'border-yellow-500/30', glow: 'glow-hold' },
    TRIM: { bg: 'bg-orange-500/15', text: 'text-orange-400', border: 'border-orange-500/30', glow: 'glow-trim' },
    EXIT: { bg: 'bg-red-500/15', text: 'text-red-400', border: 'border-red-500/30', glow: 'glow-exit' },
  };
  const c = config[signal.signal] || config.HOLD;

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border ${c.bg} ${c.text} ${c.border} ${c.glow}`}>
      <span className="font-mono text-sm font-semibold">{signal.signal}</span>
      <span className="text-xs opacity-75">— {signal.label}</span>
    </div>
  );
}

// ============================================================
// HOLDING CARD
// ============================================================
function HoldingCard({ data, index }) {
  const [expanded, setExpanded] = useState(false);

  if (data.error) {
    return (
      <div className="fade-up border border-red-500/20 rounded-lg p-4 bg-red-500/5" style={{ animationDelay: `${index * 80}ms` }}>
        <div className="flex items-center gap-3">
          <span className="font-mono font-bold text-red-400">{data.ticker}</span>
          <span className="text-xs text-red-400/70">{data.error}</span>
        </div>
      </div>
    );
  }

  const { ticker, currentPrice, marketValue, shares, compositeScore, signal, scores, metrics } = data;

  return (
    <div
      className="fade-up border border-[var(--border-default)] rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] hover:border-[var(--border-active)] transition-all duration-200 overflow-hidden"
      style={{ animationDelay: `${index * 80}ms` }}
    >
      {/* Header */}
      <div className="p-5 cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <span className="font-mono font-bold text-xl tracking-tight">{ticker}</span>
              <span className="text-xs text-[var(--text-dim)] truncate">{metrics?.name}</span>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <span className="font-mono">${currentPrice}</span>
              <span className="text-[var(--text-dim)]">×</span>
              <span className="font-mono">{shares} shares</span>
              <span className="text-[var(--text-dim)]">=</span>
              <span className="font-mono text-[var(--accent-cyan)]">${marketValue?.toLocaleString()}</span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="font-mono text-2xl font-bold" style={{
                  color: compositeScore >= 70 ? 'var(--signal-strong)' : compositeScore >= 50 ? 'var(--signal-hold)' : compositeScore >= 30 ? 'var(--signal-trim)' : 'var(--signal-exit)'
                }}>
                  {compositeScore}
                </div>
                <div className="text-[10px] text-[var(--text-dim)] uppercase tracking-widest">Score</div>
              </div>
            </div>
            <SignalBadge signal={signal} />
          </div>
        </div>

        {/* Quick metrics row */}
        <div className="mt-4 grid grid-cols-4 gap-3">
          <MetricPill label="Yield" value={`${metrics?.annualizedYield}%`} accent />
          <MetricPill label="1M NAV" value={`${metrics?.m1Change > 0 ? '+' : ''}${metrics?.m1Change}%`} positive={metrics?.m1Change >= 0} />
          <MetricPill label="3M NAV" value={`${metrics?.m3Change > 0 ? '+' : ''}${metrics?.m3Change}%`} positive={metrics?.m3Change >= 0} />
          <MetricPill label="Divs Rcvd" value={`$${metrics?.totalDivsCollected?.toLocaleString()}`} />
        </div>
      </div>

      {/* Expanded scores */}
      {expanded && (
        <div className="px-5 pb-5 pt-2 border-t border-[var(--border-default)]">
          <div className="text-xs text-[var(--text-dim)] uppercase tracking-widest mb-3">Factor Breakdown</div>
          <div className="space-y-2.5">
            <ScoreBar label="NAV Health" score={scores.navHealth} />
            <ScoreBar label="Total Return" score={scores.totalReturn} />
            <ScoreBar label="Dist. Trend" score={scores.distributionTrend} />
            <ScoreBar label="Yield Sust." score={scores.yieldSustainability} />
            <ScoreBar label="Volatility" score={scores.volatility} />
          </div>
          <div className="mt-4 flex gap-3 text-xs text-[var(--text-dim)]">
            <span>Last Div: <span className="text-[var(--text-primary)] font-mono">${metrics?.recentDiv?.toFixed(4)}</span></span>
            <span>•</span>
            <span>Divs (8mo): <span className="text-[var(--text-primary)] font-mono">{metrics?.divCount}</span></span>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// METRIC PILL
// ============================================================
function MetricPill({ label, value, positive, accent }) {
  return (
    <div className="bg-[var(--bg-primary)] rounded-md px-3 py-2 text-center">
      <div className="text-[10px] text-[var(--text-dim)] uppercase tracking-wider mb-0.5">{label}</div>
      <div className={`font-mono text-sm font-medium ${
        accent ? 'text-[var(--accent-cyan)]' :
        positive === true ? 'text-green-400' :
        positive === false ? 'text-red-400' :
        'text-[var(--text-primary)]'
      }`}>
        {value}
      </div>
    </div>
  );
}

// ============================================================
// CORRELATION MATRIX
// ============================================================
function CorrelationMatrix({ matrix, tickers }) {
  if (!matrix || tickers.length < 2) return null;

  const getCorrColor = (corr) => {
    if (corr >= 0.75) return 'bg-red-500/40 text-red-300';
    if (corr >= 0.5) return 'bg-orange-500/25 text-orange-300';
    if (corr >= 0.25) return 'bg-yellow-500/15 text-yellow-300';
    if (corr >= 0) return 'bg-green-500/10 text-green-300';
    return 'bg-blue-500/15 text-blue-300';
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-auto">
        <thead>
          <tr>
            <th className="p-2" />
            {tickers.map(t => (
              <th key={t} className="p-2 font-mono text-xs text-[var(--text-dim)] font-normal text-center">{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tickers.map((rowTicker) => (
            <tr key={rowTicker}>
              <td className="p-2 font-mono text-xs text-[var(--text-dim)]">{rowTicker}</td>
              {tickers.map((colTicker) => {
                const corr = matrix[rowTicker]?.[colTicker] ?? 0;
                const isDiagonal = rowTicker === colTicker;
                return (
                  <td key={colTicker} className="p-1">
                    <div className={`corr-cell w-14 h-10 rounded flex items-center justify-center font-mono text-xs ${
                      isDiagonal ? 'bg-[var(--border-default)] text-[var(--text-dim)]' : getCorrColor(corr)
                    }`}>
                      {isDiagonal ? '—' : corr.toFixed(2)}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ============================================================
// WARNINGS PANEL
// ============================================================
function WarningsPanel({ corrWarnings, results }) {
  const exitHoldings = results.filter(r => r.signal?.signal === 'EXIT');
  const trimHoldings = results.filter(r => r.signal?.signal === 'TRIM');

  if (!corrWarnings?.length && !exitHoldings.length && !trimHoldings.length) return null;

  return (
    <div className="space-y-3">
      {exitHoldings.map(h => (
        <div key={h.ticker} className="flex items-start gap-3 bg-red-500/8 border border-red-500/20 rounded-lg px-4 py-3">
          <span className="text-red-400 text-lg mt-0.5">⚠</span>
          <div>
            <span className="font-mono font-semibold text-red-400">{h.ticker}</span>
            <span className="text-sm text-[var(--text-secondary)] ml-2">
              Composite score {h.compositeScore} — NAV erosion is outpacing distributions. Consider exiting.
            </span>
          </div>
        </div>
      ))}
      {trimHoldings.map(h => (
        <div key={h.ticker} className="flex items-start gap-3 bg-orange-500/8 border border-orange-500/20 rounded-lg px-4 py-3">
          <span className="text-orange-400 text-lg mt-0.5">△</span>
          <div>
            <span className="font-mono font-semibold text-orange-400">{h.ticker}</span>
            <span className="text-sm text-[var(--text-secondary)] ml-2">
              Below-average score ({h.compositeScore}). Monitor closely and consider trimming.
            </span>
          </div>
        </div>
      ))}
      {corrWarnings?.map((w, i) => (
        <div key={i} className="flex items-start gap-3 bg-yellow-500/8 border border-yellow-500/20 rounded-lg px-4 py-3">
          <span className="text-yellow-400 text-lg mt-0.5">◈</span>
          <div>
            <span className="font-mono font-semibold text-yellow-400">{w.pair[0]}/{w.pair[1]}</span>
            <span className="text-sm text-[var(--text-secondary)] ml-2">{w.warning}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// PORTFOLIO SUMMARY
// ============================================================
function PortfolioSummary({ results }) {
  const valid = results.filter(r => !r.error);
  if (!valid.length) return null;

  const totalValue = valid.reduce((s, r) => s + (r.marketValue || 0), 0);
  const totalDivs = valid.reduce((s, r) => s + (r.metrics?.totalDivsCollected || 0), 0);
  const avgScore = Math.round(valid.reduce((s, r) => s + r.compositeScore, 0) / valid.length);
  const strongCount = valid.filter(r => r.signal?.signal === 'STRONG').length;
  const exitCount = valid.filter(r => r.signal?.signal === 'EXIT').length;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
      <SummaryCard label="Portfolio Value" value={`$${totalValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} />
      <SummaryCard label="Divs Collected" value={`$${totalDivs.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} accent />
      <SummaryCard label="Avg Score" value={avgScore} score />
      <SummaryCard label="Strong Holds" value={strongCount} highlight="green" />
      <SummaryCard label="Exit Signals" value={exitCount} highlight={exitCount > 0 ? 'red' : 'dim'} />
    </div>
  );
}

function SummaryCard({ label, value, accent, score, highlight }) {
  let valueColor = 'text-[var(--text-primary)]';
  if (accent) valueColor = 'text-[var(--accent-cyan)]';
  if (score) {
    valueColor = value >= 70 ? 'text-green-400' : value >= 50 ? 'text-yellow-400' : value >= 30 ? 'text-orange-400' : 'text-red-400';
  }
  if (highlight === 'green') valueColor = 'text-green-400';
  if (highlight === 'red') valueColor = 'text-red-400';
  if (highlight === 'dim') valueColor = 'text-[var(--text-dim)]';

  return (
    <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-lg p-4 text-center">
      <div className="text-[10px] text-[var(--text-dim)] uppercase tracking-widest mb-1">{label}</div>
      <div className={`font-mono text-xl font-bold ${valueColor}`}>{value}</div>
    </div>
  );
}

// ============================================================
// LOADING STATE
// ============================================================
function LoadingState({ count }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="shimmer h-20 rounded-lg" />
        ))}
      </div>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="shimmer h-36 rounded-lg" style={{ animationDelay: `${i * 100}ms` }} />
      ))}
    </div>
  );
}

// ============================================================
// MAIN PAGE
// ============================================================
export default function Home() {
  const [holdings, setHoldings] = useState([
    { ticker: 'CONY', shares: 100, costBasis: '' },
    { ticker: 'NVDY', shares: 100, costBasis: '' },
    { ticker: 'ULTY', shares: 100, costBasis: '' },
  ]);
  const [results, setResults] = useState(null);
  const [correlationMatrix, setCorrelationMatrix] = useState(null);
  const [corrWarnings, setCorrWarnings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sortBy, setSortBy] = useState('composite');

  const addHolding = () => {
    setHoldings([...holdings, { ticker: '', shares: 100, costBasis: '' }]);
  };

  const removeHolding = (idx) => {
    setHoldings(holdings.filter((_, i) => i !== idx));
  };

  const updateHolding = (idx, field, value) => {
    const updated = [...holdings];
    updated[idx] = { ...updated[idx], [field]: value };
    setHoldings(updated);
  };

  const loadPreset = (name) => {
    const tickers = PRESETS[name];
    setHoldings(tickers.map(t => ({ ticker: t, shares: 100, costBasis: '' })));
  };

  const runScan = useCallback(async () => {
    const validHoldings = holdings.filter(h => h.ticker.trim());
    if (!validHoldings.length) return;

    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const res = await fetch('/api/scanner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          holdings: validHoldings.map(h => ({
            ticker: h.ticker.trim().toUpperCase(),
            shares: parseFloat(h.shares) || 0,
            costBasis: h.costBasis ? parseFloat(h.costBasis) : null,
          })),
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Scan failed');
      }

      const data = await res.json();
      setResults(data.results);
      setCorrelationMatrix(data.correlationMatrix);
      setCorrWarnings(data.corrWarnings);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [holdings]);

  const sortedResults = results ? [...results].sort((a, b) => {
    if (a.error) return 1;
    if (b.error) return -1;
    if (sortBy === 'composite') return b.compositeScore - a.compositeScore;
    if (sortBy === 'yield') return (b.metrics?.annualizedYield || 0) - (a.metrics?.annualizedYield || 0);
    if (sortBy === 'nav') return (b.metrics?.m1Change || 0) - (a.metrics?.m1Change || 0);
    if (sortBy === 'value') return (b.marketValue || 0) - (a.marketValue || 0);
    return 0;
  }) : [];

  const validTickers = results?.filter(r => !r.error).map(r => r.ticker) || [];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <header className="mb-10">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-2 h-8 bg-[var(--accent-cyan)] rounded-full" />
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Yield Rebalancer
          </h1>
        </div>
        <p className="text-[var(--text-secondary)] ml-5">
          Score, analyze, and rebalance your weekly dividend ETF portfolio
        </p>
      </header>

      {/* Portfolio Input Section */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-semibold">Portfolio Holdings</h2>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[var(--text-dim)]">Presets:</span>
            {Object.keys(PRESETS).map(name => (
              <button
                key={name}
                onClick={() => loadPreset(name)}
                className="px-2.5 py-1 rounded border border-[var(--border-default)] text-[var(--text-secondary)] hover:border-[var(--accent-cyan)] hover:text-[var(--accent-cyan)] transition-colors"
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {holdings.map((h, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="text"
                placeholder="TICKER"
                value={h.ticker}
                onChange={(e) => updateHolding(i, 'ticker', e.target.value.toUpperCase())}
                className="font-mono w-28 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-md px-3 py-2.5 text-sm focus:border-[var(--accent-cyan)] focus:outline-none transition-colors placeholder:text-[var(--text-dim)]"
              />
              <input
                type="number"
                placeholder="Shares"
                value={h.shares}
                onChange={(e) => updateHolding(i, 'shares', e.target.value)}
                className="font-mono w-24 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-md px-3 py-2.5 text-sm focus:border-[var(--accent-cyan)] focus:outline-none transition-colors placeholder:text-[var(--text-dim)]"
              />
              <input
                type="number"
                placeholder="Cost basis (opt)"
                value={h.costBasis}
                onChange={(e) => updateHolding(i, 'costBasis', e.target.value)}
                className="font-mono flex-1 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-md px-3 py-2.5 text-sm focus:border-[var(--accent-cyan)] focus:outline-none transition-colors placeholder:text-[var(--text-dim)]"
              />
              <button
                onClick={() => removeHolding(i)}
                className="w-9 h-9 rounded-md border border-[var(--border-default)] text-[var(--text-dim)] hover:border-red-500/50 hover:text-red-400 transition-colors flex items-center justify-center text-lg"
              >
                ×
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 mt-4">
          <button
            onClick={addHolding}
            className="px-4 py-2.5 rounded-md border border-dashed border-[var(--border-default)] text-[var(--text-secondary)] hover:border-[var(--accent-cyan)] hover:text-[var(--accent-cyan)] transition-colors text-sm"
          >
            + Add Holding
          </button>
          <button
            onClick={runScan}
            disabled={loading || !holdings.some(h => h.ticker.trim())}
            className="scan-btn px-8 py-2.5 rounded-md bg-[var(--accent-cyan)] text-[var(--bg-primary)] font-semibold text-sm hover:bg-cyan-400 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Scanning...
              </span>
            ) : 'Run Scan'}
          </button>
        </div>
      </section>

      {/* Error */}
      {error && (
        <div className="mb-6 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && <LoadingState count={holdings.filter(h => h.ticker.trim()).length} />}

      {/* Results */}
      {results && !loading && (
        <div className="space-y-8">
          {/* Portfolio Summary */}
          <section>
            <PortfolioSummary results={results} />
          </section>

          {/* Warnings & Suggestions */}
          {(corrWarnings.length > 0 || results.some(r => r.signal?.signal === 'EXIT' || r.signal?.signal === 'TRIM')) && (
            <section>
              <h2 className="font-display text-lg font-semibold mb-4">⚡ Rebalance Signals</h2>
              <WarningsPanel corrWarnings={corrWarnings} results={results} />
            </section>
          )}

          {/* Sort controls */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-dim)]">Sort:</span>
            {[
              { key: 'composite', label: 'Score' },
              { key: 'yield', label: 'Yield' },
              { key: 'nav', label: '1M NAV' },
              { key: 'value', label: 'Value' },
            ].map(s => (
              <button
                key={s.key}
                onClick={() => setSortBy(s.key)}
                className={`px-2.5 py-1 rounded text-xs font-mono transition-colors ${
                  sortBy === s.key
                    ? 'bg-[var(--accent-cyan)]/15 text-[var(--accent-cyan)] border border-[var(--accent-cyan)]/30'
                    : 'text-[var(--text-dim)] border border-transparent hover:text-[var(--text-secondary)]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Holdings Cards */}
          <section className="space-y-3">
            {sortedResults.map((r, i) => (
              <HoldingCard key={r.ticker} data={r} index={i} />
            ))}
          </section>

          {/* Correlation Matrix */}
          {validTickers.length >= 2 && (
            <section>
              <h2 className="font-display text-lg font-semibold mb-4">Correlation Matrix</h2>
              <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-lg p-5 overflow-x-auto">
                <CorrelationMatrix matrix={correlationMatrix} tickers={validTickers} />
                <div className="mt-4 flex items-center gap-4 text-xs text-[var(--text-dim)]">
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-red-500/40" /> &gt;0.75 High</span>
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-orange-500/25" /> 0.50–0.75</span>
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-yellow-500/15" /> 0.25–0.50</span>
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-green-500/10" /> 0–0.25 Low</span>
                </div>
              </div>
            </section>
          )}

          {/* Methodology */}
          <section className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-lg p-5">
            <h3 className="font-display text-sm font-semibold mb-3 text-[var(--text-secondary)]">Scoring Methodology</h3>
            <div className="text-xs text-[var(--text-dim)] space-y-1.5 font-mono leading-relaxed">
              <p><span className="text-[var(--text-secondary)]">NAV Health (25%)</span> — Price erosion over 1M/3M/6M windows, recent-weighted</p>
              <p><span className="text-[var(--text-secondary)]">Total Return (25%)</span> — Price change + cumulative distributions vs cost basis</p>
              <p><span className="text-[var(--text-secondary)]">Dist. Trend (20%)</span> — Recent vs older distribution averages (declining = lower)</p>
              <p><span className="text-[var(--text-secondary)]">Yield Sustainability (15%)</span> — Yield-to-erosion ratio (is income covering NAV decay?)</p>
              <p><span className="text-[var(--text-secondary)]">Volatility (15%)</span> — Annualized vol from daily returns (lower = better)</p>
            </div>
          </section>

          <div className="text-center text-xs text-[var(--text-dim)] pb-4">
            Data via Yahoo Finance • Not financial advice • Scanned {new Date().toLocaleDateString()}
          </div>
        </div>
      )}
    </main>
  );
}
