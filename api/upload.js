import { put } from '@vercel/blob';
import { timingSafeEqual } from 'node:crypto';

function authed(req) {
  const real = String(process.env.ADMIN_PASSWORD || '');
  if (!real) return false;
  const a = Buffer.from(String(req.headers['x-admin-password'] || ''));
  const b = Buffer.from(real);
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return res.status(405).json({ error: 'Method not allowed' });
    }
    if (!authed(req)) return res.status(401).json({ error: 'Wrong password' });
    let buf = Buffer.isBuffer(req.body) ? req.body : null;
    if (!buf) {
      const chunks = [];
      let size = 0;
      for await (const c of req) {
        size += c.length;
        if (size > 3000000) return res.status(413).json({ error: 'Image too large' });
        chunks.push(c);
      }
      buf = Buffer.concat(chunks);
    }
    if (buf.length > 3000000) return res.status(413).json({ error: 'Image too large' });
    if (!(buf[0] === 0xff && buf[1] === 0xd8)) return res.status(400).json({ error: 'JPEG images only' });
    const blob = await put('shop/img/photo.jpg', buf, {
      access: 'public',
      contentType: 'image/jpeg',
      addRandomSuffix: true,
      cacheControlMaxAge: 31536000,
    });
    return res.status(200).json({ url: blob.url });
  } catch (e) {
    return res.status(500).json({ error: 'Server error', detail: String((e && e.message) || e).slice(0, 200) });
  }
}
