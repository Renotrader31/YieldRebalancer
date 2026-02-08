# Yield Rebalancer — Weekly Dividend ETF Scanner

A full-stack portfolio scanner for YieldMax and other weekly-paying dividend ETFs. Scores your holdings on 5 factors, generates rebalance signals, and shows correlation risk between positions.

## Scoring Factors

| Factor | Weight | What It Measures |
|--------|--------|------------------|
| NAV Health | 25% | Price erosion over 1M/3M/6M (recent-weighted) |
| Total Return | 25% | Price change + cumulative dividends vs cost basis |
| Distribution Trend | 20% | Are payouts growing, stable, or declining? |
| Yield Sustainability | 15% | Is yield-to-erosion ratio healthy? |
| Volatility | 15% | Annualized vol from daily returns |

## Signals

- **STRONG** (≥70): Hold or add — solid fundamentals
- **HOLD** (50-69): Maintain position, monitor
- **TRIM** (30-49): Below average — consider reducing
- **EXIT** (<30): NAV erosion outpacing income — consider selling

## Deploy to Vercel

### Quick Deploy

1. Push this repo to GitHub
2. Go to [vercel.com/new](https://vercel.com/new)
3. Import the repo
4. Deploy — no environment variables needed!

### Local Dev

```bash
npm install
npm run dev
# Open http://localhost:3000
```

## Tech Stack

- **Next.js 14** (App Router)
- **Yahoo Finance** via direct API calls (zero dependencies, no API key)
- **Tailwind CSS** for styling
- **Vercel** for deployment

## Data Source

All data comes from Yahoo Finance's chart API (free, no key, no npm package). The scanner fetches:
- 8 months of price history for NAV erosion analysis
- Dividend history for yield and trend calculations
- Current quotes for real-time pricing

> **Note:** If Yahoo Finance blocks server-side requests from Vercel IPs, you can swap the `fetchYahooChart()` function in `app/api/scanner/route.js` to use Polygon.io or FMP instead — the scoring engine is data-source agnostic.

## Presets

Comes with built-in presets for common YieldMax portfolio compositions:
- **Weekly Payers**: YMAX, YMAG, ULTY, LFGY, GPTY, SDTY, QDTY, RDTY, CHPY
- **Mag 7 Income**: NVDY, TSLY, MSTY, CONY, AMZY, GOOY, APLY
- **High Yield Mix**: MSTY, CONY, TSLY, NVDY, PLTY, NFLY, FBY

## Future Enhancements

- [ ] Save portfolio to localStorage
- [ ] Historical score tracking over time
- [ ] Sector/underlying exposure analysis
- [ ] ROC % breakdown per distribution
- [ ] Backtest: "what if I had rebalanced monthly?"
- [ ] Export to CSV
- [ ] Webhook/email alerts when signals change
