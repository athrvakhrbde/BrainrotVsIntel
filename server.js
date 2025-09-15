import express from 'express';
import fetch from 'node-fetch';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import helmet from 'helmet';
import compression from 'compression';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 8877;
const TWITTER_BEARER = (() => {
  const raw = process.env.TWITTER_BEARER || '';
  try { return decodeURIComponent(raw).trim(); } catch { return raw.trim(); }
})();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
app.use(express.json({ limit: '100kb' }));
app.use(express.static(__dirname, { maxAge: '1h', etag: true }));

// Basic health
app.get('/api/health', (_req, res) => res.json({ ok: true }));

// Fetch tweets and score heuristically
app.get('/api/score', async (req, res) => {
  try {
    if (!TWITTER_BEARER) {
      return res.status(500).json({ error: 'Server not configured with TWITTER_BEARER' });
    }
    const handle = String(req.query.handle || '').trim().replace(/^@/, '');
    if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) {
      return res.status(400).json({ error: 'Invalid handle' });
    }

    const userResp = await twitterGet(`/2/users/by/username/${handle}`);
    if (!userResp.ok) {
      const err = await userResp.json().catch(() => ({}));
      return res.status(userResp.status).json({ error: 'User lookup failed', details: err });
    }
    const user = await userResp.json();
    const userId = user?.data?.id;
    if (!userId) return res.status(404).json({ error: 'User not found' });

    const tweetsResp = await twitterGet(`/2/users/${userId}/tweets?max_results=100&tweet.fields=lang,created_at`);
    if (!tweetsResp.ok) {
      const err = await tweetsResp.json().catch(() => ({}));
      return res.status(tweetsResp.status).json({ error: 'Timeline fetch failed', details: err });
    }
    const tweetsJson = await tweetsResp.json();
    const tweets = (tweetsJson?.data || []).map(t => t.text);

    const { brainrot, intellectual, counts } = heuristicScore(tweets);
    res.json({ handle: `@${handle}`, brainrot, intellectual, counts, totalTweets: tweets.length });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Unexpected error' });
  }
});

function heuristicScore(texts) {
  if (!texts || texts.length === 0) {
    return { brainrot: 50, intellectual: 50, counts: { brainrot: 0, intellectual: 0 } };
  }
  const brainrotKeywords = ['meme', 'sigma', 'rizz', 'skibidi', 'gyatt', 'cringe', 'npc', 'doomscroll', 'fan cam', 'stan'];
  const intelKeywords = ['paper', 'research', 'thesis', 'economics', 'philosophy', 'cs', 'ai', 'math', 'science', 'read'];
  let b = 0, i = 0;
  for (const text of texts) {
    const x = text.toLowerCase();
    const bHits = brainrotKeywords.some(k => x.includes(k));
    const iHits = intelKeywords.some(k => x.includes(k));
    if (bHits && !iHits) b++;
    else if (iHits && !bHits) i++;
    else {
      // neutral or both → slight weight to neither
    }
  }
  const total = Math.max(1, b + i);
  const brainrot = Math.round((b / total) * 100);
  const intellectual = 100 - brainrot;
  return { brainrot, intellectual, counts: { brainrot: b, intellectual: i } };
}

function twitterGet(pathname) {
  const url = new URL(`https://api.twitter.com${pathname}`);
  return fetch(url, { headers: { Authorization: `Bearer ${TWITTER_BEARER}` } });
}

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});


