// Daily cron: extends the Instagram token (valid 60 days) once it is >= 7 days old,
// and stores the new token. Env: IG_TOKEN (first token), CRON_SECRET (recommended).
import { readState, writeState } from './_store.js';

const DAY = 86400000;

export default async function handler(req, res) {
  try {
    if (process.env.CRON_SECRET && req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
      return res.status(401).json({ error: 'unauthorized' });
    }
    const state = await readState().catch(() => null);
    const token = (state && state.token) || process.env.IG_TOKEN;
    if (!token) return res.status(500).json({ error: 'no token' });

    const age = state && state.refreshedAt ? Date.now() - state.refreshedAt : Infinity;
    if (age < 7 * DAY) return res.status(200).json({ refreshed: false, reason: 'token still fresh' });

    const r = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`);
    const data = await r.json();
    if (!r.ok || !data.access_token) return res.status(502).json({ error: 'refresh failed', detail: data.error && data.error.message });

    await writeState({ token: data.access_token, refreshedAt: Date.now() });
    return res.status(200).json({ refreshed: true, expires_in: data.expires_in });
  } catch (e) {
    return res.status(500).json({ error: 'failed', detail: String(e.message || e) });
  }
}
