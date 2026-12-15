/**
 * REST API Server SIMOBILE - Toko Makmur Jaya (UAS HMP)
 * Menyediakan endpoint CRUD Produk, Nested JSON Transaksi, Upload Foto Kamera, dan Data Cabang.
 * Berjalan pada http://localhost:3000
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const DB_PATH = path.join(__dirname, 'db.json');
const IMAGES_DIR = path.join(__dirname, 'images');

if (!fs.existsSync(IMAGES_DIR)) {
  fs.mkdirSync(IMAGES_DIR, { recursive: true });
}

function readDb() {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Gagal membaca db.json:', err);
    return { produk: [], transaksi: [], cabang: [] };
  }
}

function writeDb(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

function parseBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      if (!body) return resolve({});
      const contentType = req.headers['content-type'] || '';
      if (contentType.includes('application/x-www-form-urlencoded')) {
        const params = new URLSearchParams(body);
        const obj = {};
        for (const [k, v] of params.entries()) {
          obj[k] = v;
        }
        return resolve(obj);
      }
      try {
        return resolve(JSON.parse(body));
      } catch (e) {
        const params = new URLSearchParams(body);
        const obj = {};
        for (const [k, v] of params.entries()) {
          obj[k] = v;
        }
        return resolve(obj);
      }
    });
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': '*'
  });
  res.end(JSON.stringify(payload));
}

const server = http.createServer(async (req, res) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': '*'
    });
    return res.end();
  }

  const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
  const rawPathname = parsedUrl.pathname;

  // Serve uploaded camera images
  if (req.method === 'GET' && rawPathname.startsWith('/images/')) {
    const filename = decodeURIComponent(rawPathname.replace('/images/', ''));
    const filePath = path.join(IMAGES_DIR, filename);
    if (fs.existsSync(filePath)) {
      res.writeHead(200, {
        'Content-Type': 'image/png',
        'Access-Control-Allow-Origin': '*'
      });
      return fs.createReadStream(filePath).pipe(res);
    }
    res.writeHead(404);
    return res.end('Image not found');
  }

  const db = readDb();

  // Root endpoint: tampilkan seluruh isi database & daftar endpoint
  if (req.method === 'GET' && (rawPathname === '/' || rawPathname === '/api' || rawPathname === '/api/')) {
    return sendJson(res, 200, {
      status: 'SIMOBILE REST API Server Aktif',
      endpoints: [
        'http://localhost:3000/api/produk',
        'http://localhost:3000/api/transaksi',
        'http://localhost:3000/api/cabang'
      ],
      database: db
    });
  }

  // Mendukung akses dengan prefix /api/... maupun langsung /produk, /transaksi, /cabang
  const pathname = rawPathname.startsWith('/api/') ? rawPathname : '/api' + rawPathname;

  // 1. GET /api/produk (atau /api/produk.php)
  if (req.method === 'GET' && (pathname === '/api/produk' || pathname === '/api/produk.php')) {
    const idParam = parsedUrl.searchParams.get('id');
    if (idParam) {
      const item = db.produk.find((p) => p.id === Number(idParam));
      return item
        ? sendJson(res, 200, item)
        : sendJson(res, 404, { result: 'error', message: 'Produk tidak ditemukan' });
    }
    return sendJson(res, 200, db.produk);
  }

  // 2. GET /api/produk/:id
  if (req.method === 'GET' && pathname.startsWith('/api/produk/')) {
    const id = Number(pathname.split('/')[3]);
    const item = db.produk.find((p) => p.id === id);
    return item
      ? sendJson(res, 200, item)
      : sendJson(res, 404, { result: 'error', message: 'Produk tidak ditemukan' });
  }

  // 3. POST /api/produk (atau /api/new_produk.php) -> Tambah Produk Baru
  if (req.method === 'POST' && (pathname === '/api/produk' || pathname === '/api/new_produk.php')) {
    const body = await parseBody(req);
    const maxId = db.produk.length > 0 ? Math.max(...db.produk.map((p) => Number(p.id))) : 0;
    const newProduk = {
      id: maxId + 1,
      nama: String(body.nama || '').trim(),
      kategori: String(body.kategori || 'Sembako'),
      hargaBeli: Number(body.hargaBeli || 0),
      hargaJual: Number(body.hargaJual || 0),
      stok: Number(body.stok || 0),
      foto: String(body.foto || ''),
      deskripsi: String(body.deskripsi || '')
    };
    db.produk.unshift(newProduk);
    writeDb(db);
    return sendJson(res, 200, { result: 'success', data: newProduk });
  }

  // 4. PUT /api/produk/:id atau POST /api/update_produk.php -> Update Produk
  if (
    (req.method === 'PUT' && pathname.startsWith('/api/produk/')) ||
    (req.method === 'POST' && (pathname === '/api/produk/update' || pathname === '/api/update_produk.php'))
  ) {
    const body = await parseBody(req);
    const id = pathname.startsWith('/api/produk/') && pathname.split('/')[3] !== 'update'
      ? Number(pathname.split('/')[3])
      : Number(body.id);
    const idx = db.produk.findIndex((p) => Number(p.id) === id);
    if (idx === -1) {
      return sendJson(res, 404, { result: 'error', message: 'Gagal update data: Produk tidak ditemukan' });
    }
    db.produk[idx] = {
      ...db.produk[idx],
      nama: body.nama !== undefined ? String(body.nama) : db.produk[idx].nama,
      kategori: body.kategori !== undefined ? String(body.kategori) : db.produk[idx].kategori,
      hargaBeli: body.hargaBeli !== undefined ? Number(body.hargaBeli) : db.produk[idx].hargaBeli,
      hargaJual: body.hargaJual !== undefined ? Number(body.hargaJual) : db.produk[idx].hargaJual,
      stok: body.stok !== undefined ? Number(body.stok) : db.produk[idx].stok,
      foto: body.foto !== undefined ? String(body.foto) : db.produk[idx].foto,
      deskripsi: body.deskripsi !== undefined ? String(body.deskripsi) : db.produk[idx].deskripsi
    };
    writeDb(db);
    return sendJson(res, 200, { result: 'success', data: db.produk[idx] });
  }

  // 5. DELETE /api/produk/:id atau POST /api/delete_produk.php -> Hapus Produk
  if (
    (req.method === 'DELETE' && pathname.startsWith('/api/produk/')) ||
    (req.method === 'POST' && (pathname === '/api/produk/delete' || pathname === '/api/delete_produk.php'))
  ) {
    const body = await parseBody(req);
    const id = pathname.startsWith('/api/produk/') && pathname.split('/')[3] !== 'delete'
      ? Number(pathname.split('/')[3])
      : Number(body.id);
    const idx = db.produk.findIndex((p) => Number(p.id) === id);
    if (idx === -1) {
      return sendJson(res, 404, { result: 'error', message: 'Gagal menghapus data: Produk tidak ditemukan' });
    }
    db.produk.splice(idx, 1);
    writeDb(db);
    return sendJson(res, 200, { result: 'success' });
  }

  // 6. POST /api/upload-image (atau /api/upload_image.php) -> Upload Foto Kamera Base64 (Week 10)
  if (req.method === 'POST' && (pathname === '/api/upload-image' || pathname === '/api/upload_image.php')) {
    const body = await parseBody(req);
    try {
      let base64Image = body.base64 || '';
      if (base64Image.includes(',')) {
        base64Image = base64Image.split(',')[1];
      }
      const safeName = String(body.name || 'produk_' + Date.now())
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .toLowerCase();
      const filename = `${safeName}_${Date.now()}.png`;
      const filePath = path.join(IMAGES_DIR, filename);
      fs.writeFileSync(filePath, Buffer.from(base64Image, 'base64'));
      const imageUrl = `http://localhost:${PORT}/images/${filename}`;
      return sendJson(res, 200, { result: 'success', url: imageUrl });
    } catch (err) {
      return sendJson(res, 500, { result: 'fail', error: err.message });
    }
  }

  // 7. GET /api/transaksi (atau /api/transaksi.php) -> Nested JSON Transaksi (Items + Pelanggan + Cabang)
  if (req.method === 'GET' && (pathname === '/api/transaksi' || pathname === '/api/transaksi.php')) {
    const idParam = parsedUrl.searchParams.get('id');
    if (idParam) {
      const trx = db.transaksi.find((t) => t.id === idParam);
      return trx
        ? sendJson(res, 200, trx)
        : sendJson(res, 404, { result: 'error', message: 'Transaksi tidak ditemukan' });
    }
    return sendJson(res, 200, db.transaksi);
  }

  // 8. POST /api/transaksi (atau /api/new_transaksi.php) -> Simpan Transaksi & Kurangi Stok Produk
  if (req.method === 'POST' && (pathname === '/api/transaksi' || pathname === '/api/new_transaksi.php')) {
    const body = await parseBody(req);
    let items = body.items;
    if (typeof items === 'string') {
      try { items = JSON.parse(items); } catch (e) { items = []; }
    }
    let pelanggan = body.pelanggan;
    if (typeof pelanggan === 'string') {
      try { pelanggan = JSON.parse(pelanggan); } catch (e) { pelanggan = { nama: 'Pelanggan Umum', telepon: '-', alamat: '-' }; }
    }
    let cabang = body.cabang;
    if (typeof cabang === 'string') {
      try { cabang = JSON.parse(cabang); } catch (e) { cabang = db.cabang[0]; }
    }

    if (!Array.isArray(items) || items.length === 0) {
      return sendJson(res, 400, { result: 'error', message: 'Item transaksi kosong' });
    }

    // Update product stock in db.json
    for (const item of items) {
      const prod = db.produk.find((p) => Number(p.id) === Number(item.produkId));
      if (prod) {
        prod.stok = Math.max(0, Number(prod.stok) - Number(item.jumlah));
      }
    }

    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const trxCount = db.transaksi.length + 1;
    const invoiceId = body.id || `TRX-${todayStr}-${String(trxCount).padStart(3, '0')}`;

    const newTrx = {
      id: invoiceId,
      tanggal: body.tanggal || new Date().toISOString(),
      pelanggan: pelanggan || {
        nama: 'Pelanggan Umum',
        telepon: '-',
        alamat: 'pembelian langsung di kasir'
      },
      cabang: cabang || db.cabang[0],
      items: items,
      totalHarga: Number(body.totalHarga || 0),
      totalKeuntungan: Number(body.totalKeuntungan || 0),
      metodePembayaran: String(body.metodePembayaran || 'Tunai')
    };

    db.transaksi.unshift(newTrx);
    writeDb(db);
    return sendJson(res, 200, { result: 'success', data: newTrx });
  }

  // 9. GET /api/cabang -> Lokasi Cabang Toko Makmur Jaya untuk Leaflet Map
  if (req.method === 'GET' && (pathname === '/api/cabang' || pathname === '/api/cabang.php')) {
    return sendJson(res, 200, db.cabang);
  }

  sendJson(res, 404, { result: 'error', message: 'Endpoint tidak ditemukan' });
});

server.listen(PORT, () => {
  console.log(`[SIMOBILE REST API] Server berjalan di http://localhost:${PORT}`);
});
