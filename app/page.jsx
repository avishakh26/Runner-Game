import Script from 'next/script';

export default function HomePage() {
  return (
    <>
      <div id="loadingScreen">
        <div className="loading-logo">DUAL RUN</div>
        <div className="loading-bar-wrap">
          <div className="loading-bar" />
        </div>
        <div className="loading-text">INITIALISING ENGINE…</div>
      </div>

      <div id="root" className="bg-dark-bg text-gray-300 overflow-hidden">
        <header id="topBar">
          <span className="brand">DUAL RUN</span>
          <nav className="nav-links">
            <a href="#" id="navPlay">
              PLAY
            </a>
            <a href="#" id="navLab">
              CHARACTER LAB
            </a>
            <a href="/admin.html">ADMIN</a>
            <a href="https://github.com/anthropics/claude-code/issues" target="_blank" rel="noopener">
              FEEDBACK
            </a>
          </nav>
        </header>

        <main id="gameContainer" />

        <div id="mobileHint">SWIPE ← → ↑ ↓ to run &nbsp;|&nbsp; TAP to shoot</div>
      </div>

      <input
        id="nameInput"
        type="text"
        maxLength={20}
        placeholder="YOUR NAME"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="characters"
        spellCheck={false}
      />

      <Script src="https://cdn.tailwindcss.com" strategy="beforeInteractive" />
      <Script
        id="tailwind-config"
        strategy="beforeInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            tailwind.config = {
              theme: {
                extend: {
                  colors: {
                    'neon-green' : '#00ff99',
                    'neon-cyan'  : '#00e5ff',
                    'neon-pink'  : '#ff00cc',
                    'neon-yellow': '#fff000',
                    'dark-bg'    : '#0a0a1a',
                    'dark-surface':'#0d0d22',
                  },
                  fontFamily: {
                    game: ['Orbitron', 'sans-serif'],
                    mono: ['"Share Tech Mono"', 'monospace'],
                  },
                },
              },
              darkMode: 'class',
            };
            document.documentElement.classList.add('dark');
          `,
        }}
      />

      <Script src="https://cdn.jsdelivr.net/npm/phaser@3.60.0/dist/phaser.min.js" strategy="afterInteractive" />

      <Script
        id="boot-game"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            function waitForPhaser(cb, attempts = 0) {
              if (typeof Phaser !== 'undefined') { cb(); return; }
              if (attempts > 100) { console.error('Phaser failed to load'); return; }
              setTimeout(() => waitForPhaser(cb, attempts + 1), 50);
            }

            waitForPhaser(async () => {
              const ls = document.getElementById('loadingScreen');
              ls?.classList.add('hidden');
              setTimeout(() => ls?.remove(), 600);
              await import('/js/main.js');
            });
          `,
        }}
      />

      <Script
        id="nav-wiring"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            document.getElementById('navPlay')?.addEventListener('click', e => {
              e.preventDefault();
              window.game?.scene.start('MenuScene');
            });
            document.getElementById('navLab')?.addEventListener('click', e => {
              e.preventDefault();
              document.dispatchEvent(new CustomEvent('openCharacterLab'));
            });
          `,
        }}
      />

      <Script
        id="game-schema"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'VideoGame',
            name: 'DUAL RUN',
            description:
              'An endless runner browser game with dual-character control: a Runner navigating 3-lane tracks and a Fighter providing cover fire by shooting obstacles.',
            genre: ['Action', 'Endless Runner', 'Arcade'],
            gamePlatform: 'Web Browser',
            applicationCategory: 'Game',
            operatingSystem: 'Any',
            inLanguage: 'en',
          }),
        }}
      />
    </>
  );
}
