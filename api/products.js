import { put, list } from '@vercel/blob';
import { timingSafeEqual } from 'node:crypto';

const KEY = 'shop/products.json';
const CATS = ['perfumes', 'fashion', 'clothes', 'cases'];

function authed(req) {
  const real = String(process.env.ADMIN_PASSWORD || '');
  if (!real) return false;
  const a = Buffer.from(String(req.headers['x-admin-password'] || ''));
  const b = Buffer.from(real);
  return a.length === b.length && timingSafeEqual(a, b);
}

const txt = (v, n) => String(v || '').replace(/[<>]/g, '').slice(0, n);

function clean(arr) {
  if (!Array.isArray(arr) || arr.length > 300) return null;
  const out = [];
  for (const p of arr) {
    if (!p || typeof p !== 'object') return null;
    const o = {
      id: Number(p.id) || out.length + 1,
      cat: CATS.includes(p.cat) ? p.cat : 'perfumes',
      name: txt(p.name, 80),
      tag: txt(p.tag, 120),
      price: Math.max(0, Math.round(Number(p.price) || 0)),
    };
    if (Array.isArray(p.c) && p.c.length === 2 && p.c.every((x) => /^#[0-9a-fA-F]{6}$/.test(x))) o.c = p.c;
    if (typeof p.img === 'string' && p.img.length < 200000 &&
        (/^https:\/\/[^"'<>\s]+$/.test(p.img) || /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.img))) o.img = p.img;
    if (p.off) o.off = true;
    if (p.out) o.out = true;
    out.push(o);
  }
  return out;
}

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const { blobs } = await list({ prefix: KEY, limit: 1 });
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=10, stale-while-revalidate=50');
      if (!blobs.length) return res.status(200).json(null);
      const r = await fetch(blobs[0].url + '?v=' + Date.now());
      return res.status(200).json(await r.json());
    }
    if (req.method === 'PUT') {
      if (!authed(req)) return res.status(401).json({ error: 'Wrong password' });
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const data = clean(body);
      if (!data) return res.status(400).json({ error: 'Bad product list' });
      await put(KEY, JSON.stringify(data), {
        access: 'public',
        contentType: 'application/json',
        addRandomSuffix: false,
        allowOverwrite: true,
        cacheControlMaxAge: 60,
      });
      return res.status(200).json({ ok: true });
    }
    res.setHeader('Allow', 'GET, PUT');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    return res.status(500).json({ error: 'Server error', detail: String((e && e.message) || e).slice(0, 200) });
  }
}
