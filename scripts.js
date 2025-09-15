const appRoot = document.getElementById('app');

const ROUTES = {
  INPUT: 'input',
  PROCESSING: 'processing',
  RESULTS: 'results',
  SHARE: 'share',
};

function navigate(route, state = {}) {
  window.history.pushState({ route, state }, '', `#/${route}`);
  render(route, state);
}

window.onpopstate = (e) => {
  const route = e.state?.route || ROUTES.INPUT;
  const state = e.state?.state || {};
  render(route, state);
};

function render(route, state) {
  switch (route) {
    case ROUTES.PROCESSING:
      renderProcessing(state);
      break;
    case ROUTES.RESULTS:
      renderResults(state);
      break;
    case ROUTES.SHARE:
      renderShare(state);
      break;
    case ROUTES.INPUT:
    default:
      renderInput(state);
  }
}

function renderInput() {
  appRoot.innerHTML = `
    <section class="card">
      <h1 class="title">How Brainy (or Brainrot) Are You?</h1>
      <p class="subtitle">Enter your Twitter handle to find out!</p>

      <div class="row">
        <input id="handle" class="input" type="text" placeholder="e.g., @username" aria-label="Twitter Handle" autocomplete="username" inputmode="text" />
        <button id="go" class="button" aria-live="polite">Get Your Score</button>
      </div>
      <div id="inputError" class="footer" role="alert" style="display:none;color:#ff8a80;">Please enter a valid handle (letters, numbers, underscore). Example: @username</div>
      <p class="footer">By entering your Twitter handle, you agree to our <a href="/terms.html">terms and conditions</a>.</p>
    </section>
  `;

  const input = document.getElementById('handle');
  const go = document.getElementById('go');
  const error = document.getElementById('inputError');

  function submit() {
    go.disabled = true;
    const raw = input.value.trim();
    const normalized = raw.startsWith('@') ? raw.slice(1) : raw;
    const valid = /^[A-Za-z0-9_]{1,15}$/.test(normalized);
    if (!valid) {
      error.style.display = 'block';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      go.disabled = false;
      return;
    }
    const handle = `@${normalized}`;
    navigate(ROUTES.PROCESSING, { handle });
  }

  go.addEventListener('click', submit);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
}

function renderProcessing(state) {
  const { handle } = state;
  appRoot.innerHTML = `
    <section class="card">
      <h1 class="title">Hold tight!</h1>
      <p class="subtitle">We’re analyzing your tweets. It’ll just take a second.</p>
      <div class="progress"><span></span></div>
      <p class="footer" aria-live="polite">Don’t worry, we’re scanning your tweets for intellectual depth vs. brainrot vibes.</p>
      <p id="procError" class="footer" role="alert" style="display:none;color:#ff8a80;">Couldn’t reach the analysis service. Showing a local estimate instead.</p>
    </section>
  `;

  // Simulate async analysis
  setTimeout(async () => {
    try {
      const resp = await fetch(`/api/score?handle=${encodeURIComponent(handle)}`, { headers: { 'Accept': 'application/json' } });
      if (resp.ok) {
        const data = await resp.json();
        const brainrot = Number(data.brainrot);
        const intellectual = Number(data.intellectual);
        if (Number.isFinite(brainrot) && Number.isFinite(intellectual)) {
          navigate(ROUTES.RESULTS, { handle, brainrot, intellectual });
          return;
        }
      }
      // Fallback
      document.getElementById('procError').style.display = 'block';
      const { brainrot, intellectual } = deterministicScore(handle);
      navigate(ROUTES.RESULTS, { handle, brainrot, intellectual });
    } catch {
      document.getElementById('procError').style.display = 'block';
      const { brainrot, intellectual } = deterministicScore(handle);
      navigate(ROUTES.RESULTS, { handle, brainrot, intellectual });
    }
  }, 600);
}

function renderResults(state) {
  const { handle, brainrot = 70, intellectual = 30 } = state;
  appRoot.innerHTML = `
    <section class="card">
      <h1 class="title">Your Brainrot Score is In!</h1>
      <p class="subtitle">More memes, less lectures? Keep thinking but also... never stop memeing.</p>
      <h3 class="subtitle" style="margin-top: -6px;">You’re ${intellectual}% Intellectual, ${brainrot}% Brainrot</h3>

      <canvas id="chart" class="chart" width="800" height="400" aria-label="Pie chart"></canvas>

      <p class="footer">You’ve got the balance! Embrace the memes but keep flexing that intellectual muscle.</p>

      <div class="cta-row">
        <a id="tweetLink" class="button" target="_blank" rel="noopener">Share Your Score</a>
        <button id="shareImage" class="button secondary">Generate Share Image</button>
      </div>
    </section>
  `;

  // Setup tweet link
  const tweetText = encodeURIComponent(`I’m ${brainrot}% Brainrot, ${intellectual}% Intellectual. What about you #BrainrotVsIntellectual`);
  const tweetUrl = `https://twitter.com/intent/tweet?text=${tweetText}`;
  document.getElementById('tweetLink').setAttribute('href', tweetUrl);

  // Draw simple pie chart
  const canvas = document.getElementById('chart');
  drawPieChart(canvas, [
    { label: 'Brainrot', value: brainrot, color: getComputedStyle(document.documentElement).getPropertyValue('--brainrot').trim() },
    { label: 'Intellectual', value: intellectual, color: getComputedStyle(document.documentElement).getPropertyValue('--intel').trim() },
  ]);

  document.getElementById('shareImage').addEventListener('click', () => {
    navigate(ROUTES.SHARE, { handle, brainrot, intellectual });
  });
}

function drawPieChart(canvas, segments) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const radius = Math.min(canvas.width, canvas.height) * 0.35;

  const total = segments.reduce((sum, s) => sum + s.value, 0);
  let startAngle = -Math.PI / 2;

  segments.forEach(seg => {
    const angle = (seg.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, startAngle, startAngle + angle);
    ctx.closePath();
    ctx.fillStyle = seg.color;
    ctx.fill();
    startAngle += angle;
  });

  // Legend
  ctx.font = '16px Inter, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  const legendX = centerX + radius + 20;
  const legendY = centerY - 20;
  segments.forEach((seg, i) => {
    ctx.fillStyle = seg.color;
    ctx.fillRect(legendX, legendY + i * 26 - 8, 16, 16);
    ctx.fillStyle = '#c9c9ce';
    ctx.fillText(`${seg.label} ${seg.value}%`, legendX + 24, legendY + i * 26);
  });
}

function renderShare(state) {
  const { handle, brainrot, intellectual } = state;
  appRoot.innerHTML = `
    <section class="card">
      <h1 class="title">You did it!</h1>
      <p class="subtitle">Now, it’s time to brag about it.</p>
      <canvas id="shareCanvas" class="share-image" width="1200" height="630" aria-label="Share image"></canvas>
      <div class="cta-row">
        <button id="downloadImg" class="button">Download Image</button>
        <button id="back" class="button secondary">Back to Results</button>
      </div>
      <p class="footer">Tag your friends and see where they stand! Can they beat you?</p>
    </section>
  `;

  const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('shareCanvas'));
  drawShareImage(canvas, {
    background: '#1E1E1E',
    textColor: '#ffffff',
    header: 'Brainrot vs Intellectual',
    score: `${intellectual}% Intellectual, ${brainrot}% Brainrot`,
    ctaText: 'Share your score and challenge your friends!',
    hashtag: '#BrainrotVsIntellectual',
    handle,
  });

  document.getElementById('downloadImg').addEventListener('click', () => {
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'brainrot-vs-intellectual.png';
    a.click();
  });

  document.getElementById('back').addEventListener('click', () => {
    navigate(ROUTES.RESULTS, { handle, brainrot, intellectual });
  });
}

function drawShareImage(canvas, data) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  // Background
  ctx.fillStyle = data.background;
  ctx.fillRect(0, 0, w, h);

  // Gradient glow
  const grad = ctx.createRadialGradient(w*0.3, h*0.3, 50, w*0.5, h*0.5, w*0.7);
  grad.addColorStop(0, 'rgba(124,92,255,0.35)');
  grad.addColorStop(1, 'rgba(30,30,30,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Header
  ctx.fillStyle = data.textColor;
  ctx.font = 'bold 56px Inter, sans-serif';
  ctx.fillText(data.header, 60, 120);

  // Score
  ctx.font = '800 96px Inter, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(data.score, 60, 240);

  // Mini pie
  const pieX = 160;
  const pieY = 420;
  const pieR = 90;
  const brainrotPct = parseInt(data.score.match(/(\d+)% Brainrot/)?.[1] || '70', 10);
  const intelPct = parseInt(data.score.match(/(\d+)% Intellectual/)?.[1] || '30', 10);
  const segments = [
    { value: brainrotPct, color: getComputedStyle(document.documentElement).getPropertyValue('--brainrot').trim() || '#FF6347' },
    { value: intelPct, color: getComputedStyle(document.documentElement).getPropertyValue('--intel').trim() || '#1E90FF' },
  ];
  let start = -Math.PI / 2;
  const total = segments.reduce((s, a) => s + a.value, 0);
  segments.forEach(seg => {
    const angle = (seg.value/total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(pieX, pieY);
    ctx.arc(pieX, pieY, pieR, start, start + angle);
    ctx.closePath();
    ctx.fillStyle = seg.color;
    ctx.fill();
    start += angle;
  });

  // CTA and hashtag
  ctx.font = '28px Inter, sans-serif';
  ctx.fillStyle = '#c9c9ce';
  ctx.fillText(data.ctaText, 60, 520);
  ctx.fillStyle = '#8ab4ff';
  ctx.fillText(data.hashtag, 60, 570);

  // Handle badge
  if (data.handle) {
    ctx.font = '28px Inter, sans-serif';
    ctx.fillStyle = '#d1d5db';
    ctx.fillText(data.handle, 300, 420);
  }
}

// Initial render
const initialRoute = location.hash.replace('#/', '') || ROUTES.INPUT;
render(initialRoute, {});

// Deterministic scoring based on handle string (for demo stability)
function deterministicScore(handle) {
  // FNV-1a hash
  let hash = 0x811c9dc5;
  const str = handle.toLowerCase();
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = (hash >>> 0) * 0x01000193;
  }
  // Map to 0..100 for brainrot, ensure sum 100
  const brainrot = Math.round(((hash >>> 0) % 101));
  const intellectual = 100 - brainrot;
  return { brainrot, intellectual };
}


