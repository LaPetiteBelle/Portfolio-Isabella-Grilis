// Tiny helper: keep the Instagram token in a Vercel Edge Config store,
// so it can be refreshed without redeploying.
// Env vars: EDGE_CONFIG_ID, VERCEL_API_TOKEN, (optional) VERCEL_TEAM_ID
const KEY = 'ig';

function base(prefix) {
  const team = process.env.VERCEL_TEAM_ID ? `?teamId=${encodeURIComponent(process.env.VERCEL_TEAM_ID)}` : '';
  return `https://api.vercel.com/v1/${prefix}/${process.env.EDGE_CONFIG_ID}/items${team}`;
}
const headers = () => ({
  Authorization: `Bearer ${process.env.VERCEL_API_TOKEN}`,
  'Content-Type': 'application/json',
});
const configured = () => !!(process.env.EDGE_CONFIG_ID && process.env.VERCEL_API_TOKEN);

// Vercel renamed Edge Config -> Global Config; try both API paths.
async function call(method, body) {
  let last;
  for (const prefix of ['edge-config', 'global-config']) {
    const r = await fetch(base(prefix), { method, headers: headers(), body });
    if (r.status !== 404) return r;
    last = r;
  }
  return last;
}

export async function readState() {
  if (!configured()) return null;
  const r = await call('GET');
  if (!r.ok) return null;
  const items = await r.json();
  const list = Array.isArray(items) ? items : Object.entries(items).map(([key, value]) => ({ key, value }));
  const hit = list.find((i) => i.key === KEY);
  return hit ? hit.value : null; // { token, refreshedAt }
}

export async function writeState(value) {
  const r = await call('PATCH', JSON.stringify({ items: [{ operation: 'upsert', key: KEY, value }] }));
  if (!r.ok) throw new Error('store write failed: ' + r.status);
}
