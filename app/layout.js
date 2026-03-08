import './globals.css';

export const metadata = {
  title: 'DUAL RUN — Endless Runner × Shooter',
  description:
    'A high-performance dual-character endless runner game. Control the Runner and the Fighter simultaneously. Dodge obstacles, shoot drones, climb the leaderboard.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body>{children}</body>
    </html>
  );
}
