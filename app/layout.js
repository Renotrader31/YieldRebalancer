import './globals.css';

export const metadata = {
  title: 'Yield Rebalancer | Weekly Dividend ETF Scanner',
  description: 'Score and rebalance your YieldMax & weekly dividend ETF portfolio',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        {children}
      </body>
    </html>
  );
}
