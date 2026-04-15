/**
 * ═══════════════════════════════════════════════════════════
 *  MYSTIC VEIL TAROT — Zero-Dependency Node.js Server
 *  Uses only built-in modules: http, fs, path
 *  Serves the frontend and provides API endpoints for
 *  tarot card data and testimonials management.
 * ═══════════════════════════════════════════════════════════
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;

const CARDS_PATH = path.join(__dirname, '..', 'data', 'tarot-cards.json');
const TESTIMONIALS_PATH = path.join(__dirname, '..', 'data', 'testimonials.json');
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

const MIME_TYPES = {
  '.html': 'text/html',
  '.css':  'text/css',
  '.js':   'application/javascript',
  '.json': 'application/json',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
};

function readJSON(fp) { return JSON.parse(fs.readFileSync(fp, 'utf-8')); }
function writeJSON(fp, d) { fs.writeFileSync(fp, JSON.stringify(d, null, 2), 'utf-8'); }
function sendJSON(res, code, data) {
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', c => { body += c; });
    req.on('end', () => { try { resolve(body ? JSON.parse(body) : {}); } catch(e) { reject(e); } });
    req.on('error', reject);
  });
}

function serveStatic(res, urlPath) {
  let filePath = path.join(PUBLIC_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(PUBLIC_DIR)) { res.writeHead(403); return res.end('Forbidden'); }
  const ext = path.extname(filePath);
  const ct = MIME_TYPES[ext] || 'application/octet-stream';
  fs.readFile(filePath, (err, data) => {
    if (err) {
      fs.readFile(path.join(PUBLIC_DIR, 'index.html'), (e2, html) => {
        if (e2) { res.writeHead(404); res.end('Not found'); }
        else { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(html); }
      });
    } else { res.writeHead(200, { 'Content-Type': ct }); res.end(data); }
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const p = url.pathname;
  const m = req.method;

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (m === 'OPTIONS') { res.writeHead(204); return res.end(); }

  try {
    // GET /api/cards
    if (m === 'GET' && p === '/api/cards') {
      return sendJSON(res, 200, readJSON(CARDS_PATH).majorArcana);
    }
    // GET /api/spreads
    if (m === 'GET' && p === '/api/spreads') {
      return sendJSON(res, 200, readJSON(CARDS_PATH).spreads);
    }
    // POST /api/reading
    if (m === 'POST' && p === '/api/reading') {
      const { spread } = await parseBody(req);
      const data = readJSON(CARDS_PATH);
      const cfg = data.spreads[spread];
      if (!cfg) return sendJSON(res, 400, { error: 'Invalid spread' });
      const cards = [...data.majorArcana];
      for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [cards[i], cards[j]] = [cards[j], cards[i]];
      }
      const drawn = cfg.positions.map((pos, i) => ({
        ...cards[i], position: pos, isReversed: Math.random() < 0.3
      }));
      return sendJSON(res, 200, { spread: cfg, cards: drawn });
    }
    // GET /api/testimonials
    if (m === 'GET' && p === '/api/testimonials') {
      return sendJSON(res, 200, readJSON(TESTIMONIALS_PATH).testimonials);
    }
    // POST /api/testimonials
    if (m === 'POST' && p === '/api/testimonials') {
      const { name, avatar, initials, rating, quote } = await parseBody(req);
      if (!name || !quote || !rating) return sendJSON(res, 400, { error: 'Missing fields' });
      const data = readJSON(TESTIMONIALS_PATH);
      const newId = data.testimonials.length ? Math.max(...data.testimonials.map(t => t.id)) + 1 : 1;
      const t = { id: newId, name, avatar: avatar||null,
        initials: initials || name.split(' ').map(w=>w[0]).join('').toUpperCase(),
        rating: Math.min(5, Math.max(1, +rating)), quote,
        date: new Date().toISOString().split('T')[0] };
      data.testimonials.push(t);
      writeJSON(TESTIMONIALS_PATH, data);
      return sendJSON(res, 201, t);
    }
    // PUT /api/testimonials/:id
    const putM = m === 'PUT' && p.match(/^\/api\/testimonials\/(\d+)$/);
    if (putM) {
      const id = +putM[1], body = await parseBody(req);
      const data = readJSON(TESTIMONIALS_PATH);
      const idx = data.testimonials.findIndex(t => t.id === id);
      if (idx === -1) return sendJSON(res, 404, { error: 'Not found' });
      data.testimonials[idx] = { ...data.testimonials[idx], ...body, id };
      writeJSON(TESTIMONIALS_PATH, data);
      return sendJSON(res, 200, data.testimonials[idx]);
    }
    // DELETE /api/testimonials/:id
    const delM = m === 'DELETE' && p.match(/^\/api\/testimonials\/(\d+)$/);
    if (delM) {
      const id = +delM[1];
      const data = readJSON(TESTIMONIALS_PATH);
      const idx = data.testimonials.findIndex(t => t.id === id);
      if (idx === -1) return sendJSON(res, 404, { error: 'Not found' });
      data.testimonials.splice(idx, 1);
      writeJSON(TESTIMONIALS_PATH, data);
      return sendJSON(res, 200, { success: true });
    }

    // Static files
    serveStatic(res, p);
  } catch (err) {
    console.error('Error:', err);
    sendJSON(res, 500, { error: 'Internal server error' });
  }
});

server.listen(PORT, () => {
  console.log(`\n  ✦ Mystic Veil Tarot is live at http://localhost:${PORT}\n`);
});
