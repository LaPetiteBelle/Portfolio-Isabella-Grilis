// GET /api/followers -> { followers: number }
import { readState } from './_store.js';

export default async function handler(req, res) {
  try {
    const state = await readState().catch(() => null);
    const token = (state && state.token) || process.env.IG_TOKEN;
    if (!token) return res.status(500).json({ error: 'no token' });
    const r = await fetch(`https://graph.instagram.com/me?fields=followers_count&access_token=${encodeURIComponent(token)}`);
    const data = await r.json();
    if (!r.ok || typeof data.followers_count !== 'number') return res.status(502).json({ error: 'Instagram API error' });
    res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400');
    return res.status(200).json({ followers: data.followers_count });
  } catch (e) {
    return res.status(500).json({ error: 'failed' });
  }
}
