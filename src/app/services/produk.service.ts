import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, Subject, firstValueFrom } from 'rxjs';
import { DexieService } from './dexie.service';

export interface Produk {
  id: number;
  nama: string;
  kategori: string;
  hargaBeli: number;
  hargaJual: number;
  stok: number;
  foto: string;
  deskripsi: string;
}

export interface CabangToko {
  id: number;
  nama: string;
  alamat: string;
  jamOperasional: string;
  telepon: string;
  kepalaCabang: string;
  lat: number;
  lon: number;
}

@Injectable({
  providedIn: 'root'
})
export class ProdukService {
  public readonly DEFAULT_IMAGE = 'https://placehold.co/400x400/2e7d32/ffffff?text=No+Photo';
  public apiUrl = 'http://localhost:3000/api';

  public isOfflineMode = false;
  public isSimulatedOffline = false;
  public lastSyncMessage = '';
  public syncCompleted$ = new Subject<string>();

  // Ketentuan #1 & #6 Soal UAS: Seluruh data produk & cabang berasal dari konsumsi REST API dan di-cache ke IndexedDB (tidak ada lagi data dummy in-memory)
  private listProduk: Produk[] = [];
  public defaultCabangList: CabangToko[] = [];

  constructor(
    private http: HttpClient,
    private dexieService: DexieService
  ) {
    const savedSimOffline = localStorage.getItem('simobile_simulated_offline');
    this.isSimulatedOffline = savedSimOffline === 'true';

    this.restoreCacheFromIndexedDb();

    // Auto-sync listener saat koneksi internet kembali menyala
    window.addEventListener('online', () => {
      if (!this.isSimulatedOffline) {
        this.syncOfflineData();
      }
    });
    window.addEventListener('offline', () => {
      this.isOfflineMode = true;
    });
  }

  private async restoreCacheFromIndexedDb() {
    try {
      const cachedProduk = await this.dexieService.getAllCachedProduk();
      if (cachedProduk && cachedProduk.length > 0) {
        this.listProduk = cachedProduk;
      }
      const cachedCabang = await this.dexieService.getAllCachedCabang();
      if (cachedCabang && cachedCabang.length > 0) {
        this.defaultCabangList = cachedCabang;
      }
    } catch (err) {
      console.warn('Gagal membaca cache awal dari IndexedDB:', err);
    }
  }

  setSimulatedOffline(offline: boolean): void {
    this.isSimulatedOffline = offline;
    localStorage.setItem('simobile_simulated_offline', offline.toString());
    this.isOfflineMode = offline || !navigator.onLine;
    if (!offline && navigator.onLine) {
      this.syncOfflineData();
    }
  }

  // Week 8: GET daftar produk dari REST API
  produkListApi(): Observable<Produk[]> {
    return this.http.get<Produk[]>(`${this.apiUrl}/produk`);
  }

  // Week 8: GET detail produk dari REST API
  produkDetailApi(id: number): Observable<Produk> {
    return this.http.get<Produk>(`${this.apiUrl}/produk.php?id=${id}`);
  }

  // Week 9: POST tambah produk ke REST API (x-www-form-urlencoded)
  addProdukApi(data: Omit<Produk, 'id'>): Observable<any> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new URLSearchParams();
    body.set('nama', data.nama);
    body.set('kategori', data.kategori);
    body.set('hargaBeli', data.hargaBeli.toString());
    body.set('hargaJual', data.hargaJual.toString());
    body.set('stok', data.stok.toString());
    body.set('foto', data.foto || '');
    body.set('deskripsi', data.deskripsi || '');
    return this.http.post(`${this.apiUrl}/new_produk.php`, body.toString(), { headers });
  }

  // Week 9: POST update produk ke REST API
  updateProdukApi(id: number, data: Partial<Produk>): Observable<any> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new URLSearchParams();
    body.set('id', id.toString());
    if (data.nama !== undefined) body.set('nama', data.nama);
    if (data.kategori !== undefined) body.set('kategori', data.kategori);
    if (data.hargaBeli !== undefined) body.set('hargaBeli', data.hargaBeli.toString());
    if (data.hargaJual !== undefined) body.set('hargaJual', data.hargaJual.toString());
    if (data.stok !== undefined) body.set('stok', data.stok.toString());
    if (data.foto !== undefined) body.set('foto', data.foto);
    if (data.deskripsi !== undefined) body.set('deskripsi', data.deskripsi);
    return this.http.post(`${this.apiUrl}/update_produk.php`, body.toString(), { headers });
  }

  // Week 9: POST hapus produk ke REST API
  deleteProdukApi(id: number): Observable<any> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new URLSearchParams();
    body.set('id', id.toString());
    return this.http.post(`${this.apiUrl}/delete_produk.php`, body.toString(), { headers });
  }

  // Week 10: POST upload foto kamera base64 ke REST API
  uploadImage(p_name: string, p_base64: string): Observable<any> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new URLSearchParams();
    body.set('name', p_name.toString());
    body.set('base64', p_base64.toString());
    return this.http.post(`${this.apiUrl}/upload_image.php`, body.toString(), { headers });
  }

  // Week 14: GET daftar cabang toko untuk Leaflet Map
  cabangListApi(): Observable<CabangToko[]> {
    return this.http.get<CabangToko[]>(`${this.apiUrl}/cabang`);
  }

  async loadCabangWithOfflineFallback(): Promise<{
    data: CabangToko[];
    fromCache: boolean;
    errorMessage: string;
  }> {
    if (!this.isSimulatedOffline && navigator.onLine) {
      try {
        const apiCabang = await firstValueFrom(this.cabangListApi());
        if (Array.isArray(apiCabang) && apiCabang.length > 0) {
          this.defaultCabangList = apiCabang;
          await this.dexieService.saveCabangCache(apiCabang);
          return { data: [...apiCabang], fromCache: false, errorMessage: '' };
        }
      } catch (err) {
        console.warn('Gagal mengambil data cabang dari REST API, memuat dari IndexedDB:', err);
      }
    }

    const cachedCabang = await this.dexieService.getAllCachedCabang();
    if (cachedCabang && cachedCabang.length > 0) {
      this.defaultCabangList = cachedCabang;
    }
    return {
      data: [...this.defaultCabangList],
      fromCache: true,
      errorMessage: 'Tidak dapat terhubung ke REST API Cabang. Menampilkan data lokasi cabang dari cache IndexedDB.'
    };
  }

  // Load produk dari API dengan fallback IndexedDB saat offline
  async loadProdukWithOfflineFallback(): Promise<{
    data: Produk[];
    fromCache: boolean;
    errorMessage: string;
  }> {
    if (this.isSimulatedOffline || !navigator.onLine) {
      this.isOfflineMode = true;
      const cached = await this.dexieService.getAllCachedProduk();
      this.listProduk = cached;
      return {
        data: [...this.listProduk],
        fromCache: true,
        errorMessage: 'Perangkat sedang offline. Menampilkan daftar produk terakhir dari cache IndexedDB.'
      };
    }

    try {
      await this.syncOfflineData();

      const apiData = await firstValueFrom(this.produkListApi());
      if (Array.isArray(apiData)) {
        this.listProduk = apiData.map(p => ({
          ...p,
          id: Number(p.id),
          hargaBeli: Number(p.hargaBeli),
          hargaJual: Number(p.hargaJual),
          stok: Number(p.stok)
        }));
        this.isOfflineMode = false;
        await this.dexieService.saveProdukCache(this.listProduk);

        // Juga muat & cache data cabang di background jika belum ada
        if (this.defaultCabangList.length === 0) {
          this.loadCabangWithOfflineFallback();
        }

        return {
          data: [...this.listProduk],
          fromCache: false,
          errorMessage: ''
        };
      }
    } catch (err) {
      console.warn('REST API tidak terjangkau, beralih ke cache IndexedDB:', err);
    }

    this.isOfflineMode = true;
    const cached = await this.dexieService.getAllCachedProduk();
    this.listProduk = cached || [];
    return {
      data: [...this.listProduk],
      fromCache: true,
      errorMessage: 'Tidak dapat terhubung ke server REST API. Menampilkan daftar produk terakhir dari cache IndexedDB.'
    };
  }

  // Sinkronisasi otomatis antrean perubahan offline ke REST API saat kembali online
  async syncOfflineData(): Promise<number> {
    if (this.isSimulatedOffline || !navigator.onLine) {
      return 0;
    }
    try {
      const pendingList = await this.dexieService.getAllPendingSync();
      if (!pendingList || pendingList.length === 0) {
        return 0;
      }

      let syncedCount = 0;
      for (const item of pendingList) {
        try {
          if (item.type === 'ADD_PRODUK') {
            await firstValueFrom(this.addProdukApi(item.payload));
          } else if (item.type === 'UPDATE_PRODUK') {
            await firstValueFrom(this.updateProdukApi(item.payload.id, item.payload.data));
          } else if (item.type === 'DELETE_PRODUK') {
            await firstValueFrom(this.deleteProdukApi(item.payload.id));
          } else if (item.type === 'ADD_TRANSAKSI') {
            const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
            const body = new URLSearchParams();
            body.set('id', item.payload.id);
            body.set('tanggal', item.payload.tanggal);
            body.set('pelanggan', JSON.stringify(item.payload.pelanggan));
            body.set('cabang', JSON.stringify(item.payload.cabang));
            body.set('items', JSON.stringify(item.payload.items));
            body.set('totalHarga', item.payload.totalHarga.toString());
            body.set('totalKeuntungan', item.payload.totalKeuntungan.toString());
            body.set('metodePembayaran', item.payload.metodePembayaran);
            await firstValueFrom(this.http.post(`${this.apiUrl}/new_transaksi.php`, body.toString(), { headers }));
          }
          if (item.id !== undefined) {
            await this.dexieService.removePendingSync(item.id);
          }
          syncedCount++;
        } catch (innerErr) {
          console.warn('Gagal menyinkronkan item antrean:', innerErr);
          break;
        }
      }

      if (syncedCount > 0) {
        const freshData = await firstValueFrom(this.produkListApi());
        if (Array.isArray(freshData)) {
          this.listProduk = freshData;
          await this.dexieService.saveProdukCache(this.listProduk);
        }
        this.isOfflineMode = false;
        this.lastSyncMessage = `Sinkronisasi otomatis berhasil (${syncedCount} perubahan offline terkirim ke server).`;
        this.syncCompleted$.next(this.lastSyncMessage);
      }
      return syncedCount;
    } catch (err) {
      return 0;
    }
  }

  getProduk(): Produk[] {
    return [...this.listProduk];
  }

  getProdukById(id: number): Produk | undefined {
    return this.listProduk.find(p => Number(p.id) === Number(id));
  }

  getKategoriList(): string[] {
    const categories = this.listProduk.map(p => p.kategori);
    return ['Semua', ...Array.from(new Set(categories))];
  }

  searchProduk(query: string = '', kategori: string = 'Semua'): Produk[] {
    let result = [...this.listProduk];

    if (kategori && kategori !== 'Semua') {
      result = result.filter(p => p.kategori.toLowerCase() === kategori.toLowerCase());
    }

    if (query && query.trim() !== '') {
      const q = query.toLowerCase().trim();
      result = result.filter(p =>
        p.nama.toLowerCase().includes(q) ||
        p.kategori.toLowerCase().includes(q) ||
        (p.deskripsi && p.deskripsi.toLowerCase().includes(q))
      );
    }

    return result;
  }

  // CRUD Tambah Produk (API + IndexedDB Cache)
  async tambahProduk(data: Omit<Produk, 'id'>): Promise<{ produk: Produk; syncedToApi: boolean }> {
    const newId = this.listProduk.length > 0 ? Math.max(...this.listProduk.map(p => Number(p.id))) + 1 : 1;
    const optimisticProduk: Produk = {
      id: newId,
      ...data,
      hargaBeli: Number(data.hargaBeli),
      hargaJual: Number(data.hargaJual),
      stok: Number(data.stok),
      foto: data.foto || ''
    };

    if (!this.isSimulatedOffline && navigator.onLine) {
      try {
        const res = await firstValueFrom(this.addProdukApi(optimisticProduk));
        const savedProduk: Produk = res && res.data ? res.data : optimisticProduk;
        this.listProduk.unshift(savedProduk);
        await this.dexieService.putCachedProduk(savedProduk);
        this.isOfflineMode = false;
        return { produk: savedProduk, syncedToApi: true };
      } catch (err) {
        console.warn('Gagal tambah produk ke API, menyimpan ke antrean IndexedDB:', err);
      }
    }

    this.isOfflineMode = true;
    this.listProduk.unshift(optimisticProduk);
    await this.dexieService.putCachedProduk(optimisticProduk);
    await this.dexieService.addPendingSync('ADD_PRODUK', optimisticProduk);
    return { produk: optimisticProduk, syncedToApi: false };
  }

  // CRUD Update Produk (API + IndexedDB Cache)
  async updateProduk(id: number, data: Partial<Produk>): Promise<{ success: boolean; syncedToApi: boolean }> {
    const index = this.listProduk.findIndex(p => Number(p.id) === Number(id));
    if (index === -1) {
      return { success: false, syncedToApi: false };
    }

    const updatedProduk: Produk = {
      ...this.listProduk[index],
      ...data,
      id: Number(id)
    };
    this.listProduk[index] = updatedProduk;
    await this.dexieService.putCachedProduk(updatedProduk);

    if (!this.isSimulatedOffline && navigator.onLine) {
      try {
        await firstValueFrom(this.updateProdukApi(id, updatedProduk));
        this.isOfflineMode = false;
        return { success: true, syncedToApi: true };
      } catch (err) {
        console.warn('Gagal update produk ke API, masuk antrean sync IndexedDB:', err);
      }
    }

    this.isOfflineMode = true;
    await this.dexieService.addPendingSync('UPDATE_PRODUK', { id, data: updatedProduk });
    return { success: true, syncedToApi: false };
  }

  // CRUD Hapus Produk (API + IndexedDB Cache)
  async hapusProduk(id: number): Promise<{ success: boolean; syncedToApi: boolean }> {
    const index = this.listProduk.findIndex(p => Number(p.id) === Number(id));
    if (index === -1) {
      return { success: false, syncedToApi: false };
    }

    this.listProduk.splice(index, 1);
    await this.dexieService.removeCachedProduk(Number(id));

    if (!this.isSimulatedOffline && navigator.onLine) {
      try {
        await firstValueFrom(this.deleteProdukApi(id));
        this.isOfflineMode = false;
        return { success: true, syncedToApi: true };
      } catch (err) {
        console.warn('Gagal hapus produk di API, masuk antrean sync IndexedDB:', err);
      }
    }

    this.isOfflineMode = true;
    await this.dexieService.addPendingSync('DELETE_PRODUK', { id });
    return { success: true, syncedToApi: false };
  }

  kurangiStok(id: number, jumlah: number): boolean {
    const produk = this.getProdukById(id);
    if (produk && produk.stok >= jumlah) {
      produk.stok -= jumlah;
      this.dexieService.putCachedProduk(produk);
      return true;
    }
    return false;
  }
}
