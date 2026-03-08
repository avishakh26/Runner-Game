export default function Head() {
  return (
    <>
      <meta charSet="UTF-8" />
      <meta
        name="viewport"
        content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"
      />
      <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
      <meta name="keywords" content="dual run, endless runner, shooting game, browser game, arcade, phaser" />
      <meta name="author" content="Dual Run Studio" />
      <meta name="robots" content="index, follow" />
      <link rel="canonical" href="/" />

      <meta property="og:title" content="DUAL RUN — Endless Runner × Shooter" />
      <meta property="og:description" content="Run. Fight. Survive. A dual-character browser game built with Phaser 3." />
      <meta property="og:type" content="website" />
      <meta property="og:image" content="/assets/og-preview.png" />
      <meta property="og:url" content="/" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content="DUAL RUN" />
      <meta name="twitter:description" content="Run. Fight. Survive." />
      <meta name="twitter:image" content="/assets/og-preview.png" />

      <meta name="theme-color" content="#0a0a1a" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      <meta name="apple-mobile-web-app-title" content="DUAL RUN" />

      <link rel="apple-touch-icon" href="/assets/icon-192.png" />
      <link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32.png" />
      <link rel="manifest" href="/manifest.json" />

      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Share+Tech+Mono&display=swap"
      />
      <link rel="stylesheet" href="/css/style.css" />
      <link rel="preload" href="https://cdn.jsdelivr.net/npm/phaser@3.60.0/dist/phaser.min.js" as="script" />
    </>
  );
}
