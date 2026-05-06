let cachedPayload = null;
let cachedAt = 0;

const ONE_HOUR_MS = 60 * 60 * 1000;

async function fetchInstagramPosts(accessToken) {
  const limit = 25;
  const fields = [
    'id',
    'caption',
    'media_type',
    'media_url',
    'permalink',
    'thumbnail_url',
    'timestamp',
  ].join(',');

  let url = `https://graph.instagram.com/me/media?fields=${encodeURIComponent(
    fields,
  )}&limit=${limit}&access_token=${encodeURIComponent(accessToken)}`;

  const all = [];
  while (url && all.length < 50) {
    // eslint-disable-next-line no-await-in-loop
    const response = await fetch(url);
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      const error = new Error(`Instagram API error (${response.status})`);
      error.detail = detail;
      throw error;
    }

    // eslint-disable-next-line no-await-in-loop
    const json = await response.json();
    if (Array.isArray(json?.data)) {
      all.push(...json.data);
    }
    url = json?.paging?.next || null;
  }

  const posts = all
    .filter((post) => post?.permalink && (post?.thumbnail_url || post?.media_url))
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 4);

  return {
    generated_at: new Date().toISOString(),
    profile_url: 'https://www.instagram.com/tavolonatureandtourism/?__pwa=1',
    posts,
  };
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!accessToken) {
    res.status(200).json({
      generated_at: new Date().toISOString(),
      profile_url: 'https://www.instagram.com/tavolonatureandtourism/?__pwa=1',
      posts: [],
      warning: 'Missing INSTAGRAM_ACCESS_TOKEN on server.',
    });
    return;
  }

  const cacheTtlMs = Number.parseInt(process.env.INSTAGRAM_CACHE_TTL_MS || '', 10);
  const ttl = Number.isFinite(cacheTtlMs) ? cacheTtlMs : ONE_HOUR_MS;

  if (cachedPayload && Date.now() - cachedAt < ttl) {
    res.setHeader('Cache-Control', `public, max-age=${Math.floor(ttl / 1000)}`);
    res.status(200).json(cachedPayload);
    return;
  }

  try {
    const payload = await fetchInstagramPosts(accessToken);
    cachedPayload = payload;
    cachedAt = Date.now();
    res.setHeader('Cache-Control', `public, max-age=${Math.floor(ttl / 1000)}`);
    res.status(200).json(payload);
  } catch (error) {
    res.status(200).json({
      generated_at: new Date().toISOString(),
      profile_url: 'https://www.instagram.com/tavolonatureandtourism/?__pwa=1',
      posts: [],
      error: error?.message || 'Failed to fetch Instagram posts.',
    });
  }
}

