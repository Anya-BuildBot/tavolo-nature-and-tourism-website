export default async function handler(req, res) {
  const baseUrl =
    process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : `${req.headers['x-forwarded-proto'] || 'https'}://${req.headers.host}`;

  try {
    const response = await fetch(`${baseUrl}/api/instagram`, {
      headers: { 'User-Agent': 'vercel-cron' },
    });
    const json = await response.json().catch(() => null);
    res.status(200).json({
      ok: true,
      warmed: true,
      generated_at: json?.generated_at || null,
      count: Array.isArray(json?.posts) ? json.posts.length : 0,
    });
  } catch (error) {
    res.status(200).json({ ok: false, error: error?.message || 'Cron failed.' });
  }
}

