import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';
import { KeranjangService, PelangganDraft } from './keranjang.service';
import { ProdukService } from './produk.service';
import { DexieService } from './dexie.service';

export interface TransaksiItem {
  produkId: number;
  namaProduk: string;
  hargaBeli: number;
  hargaJual: number;
  jumlah: number;
  subtotal: number;
}

export interface PelangganTransaksi {
  nama: string;
  telepon: string;
  alamat: string;
}

export interface CabangTransaksi {
  id: number;
  nama: string;
  alamat: string;
}

// Ketentuan #2 Soal UAS: Struktur Nested JSON dengan Model/Interface TypeScript
export interface Transaksi {
  id: string;
  tanggal: Date | string;
  pelanggan: PelangganTransaksi;
  cabang: CabangTransaksi;
  items: TransaksiItem[];
  totalHarga: number;
  totalKeuntungan: number;
  metodePembayaran: string;
}

export interface RingkasanDashboard {
  totalProduk: number;
  totalTransaksiHariIni: number;
  totalPenjualanHariIni: number;
  totalKeuntunganHariIni: number;
  produkTerlaris: string;
  jumlahTerlaris: number;
}

@Injectable({
  providedIn: 'root'
})
export class TransaksiService {
  // Ketentuan #1 Soal UAS: Seluruh sumber data transaksi berasal dari REST API & cache IndexedDB (bukan in-memory)
  private riwayatTransaksi: Transaksi[] = [];

  constructor(
    private http: HttpClient,
    private produkService: ProdukService,
    private keranjangService: KeranjangService,
    private dexieService: DexieService
  ) {
    this.restoreTransaksiCacheFromIndexedDb();
  }

  private async restoreTransaksiCacheFromIndexedDb() {
    try {
      const cached = await this.dexieService.getAllCachedTransaksi();
      if (cached && cached.length > 0) {
        this.riwayatTransaksi = cached;
      }
    } catch (err) {
      console.warn('Gagal membaca cache transaksi dari IndexedDB:', err);
    }
  }

  // Week 8: GET daftar transaksi Nested JSON dari REST API
  transaksiListApi(): Observable<Transaksi[]> {
    return this.http.get<Transaksi[]>(`${this.produkService.apiUrl}/transaksi.php`);
  }

  // Week 9: POST transaksi baru ke REST API
  addTransaksiApi(trx: Transaksi): Observable<any> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new URLSearchParams();
    body.set('id', trx.id);
    body.set('tanggal', typeof trx.tanggal === 'string' ? trx.tanggal : trx.tanggal.toISOString());
    body.set('pelanggan', JSON.stringify(trx.pelanggan));
    body.set('cabang', JSON.stringify(trx.cabang));
    body.set('items', JSON.stringify(trx.items));
    body.set('totalHarga', trx.totalHarga.toString());
    body.set('totalKeuntungan', trx.totalKeuntungan.toString());
    body.set('metodePembayaran', trx.metodePembayaran);
    return this.http.post(`${this.produkService.apiUrl}/new_transaksi.php`, body.toString(), { headers });
  }

  async loadTransaksiWithOfflineFallback(): Promise<{
    data: Transaksi[];
    fromCache: boolean;
    errorMessage: string;
  }> {
    if (this.produkService.isSimulatedOffline || !navigator.onLine) {
      const cached = await this.dexieService.getAllCachedTransaksi();
      this.riwayatTransaksi = cached || [];
      return {
        data: [...this.riwayatTransaksi],
        fromCache: true,
        errorMessage: 'Mode Offline Aktif. Menampilkan riwayat transaksi dari cache IndexedDB.'
      };
    }

    try {
      const apiData = await firstValueFrom(this.transaksiListApi());
      if (Array.isArray(apiData)) {
        this.riwayatTransaksi = apiData;
        await this.dexieService.saveTransaksiCache(this.riwayatTransaksi);
        return {
          data: [...this.riwayatTransaksi],
          fromCache: false,
          errorMessage: ''
        };
      }
    } catch (err) {
      console.warn('Gagal mengambil transaksi dari REST API, memuat dari IndexedDB:', err);
    }

    const cached = await this.dexieService.getAllCachedTransaksi();
    this.riwayatTransaksi = cached || [];
    return {
      data: [...this.riwayatTransaksi],
      fromCache: true,
      errorMessage: 'Server REST API tidak terjangkau. Menampilkan riwayat transaksi terakhir dari IndexedDB.'
    };
  }

  getRiwayat(): Transaksi[] {
    return [...this.riwayatTransaksi];
  }

  getTransaksiById(id: string): Transaksi | undefined {
    return this.riwayatTransaksi.find(t => t.id === id);
  }

  async prosesCheckout(
    metodePembayaran: string = 'Tunai',
    pelangganInput?: PelangganDraft,
    cabangId: number = 1
  ): Promise<{ success: boolean; message: string; transaksi?: Transaksi; syncedToApi?: boolean }> {
    const cartItems = this.keranjangService.getKeranjang();
    if (cartItems.length === 0) {
      return { success: false, message: 'Keranjang belanja masih kosong!' };
    }

    for (const item of cartItems) {
      const p = this.produkService.getProdukById(item.produk.id);
      if (!p || p.stok < item.jumlah) {
        return {
          success: false,
          message: `Stok ${item.produk.nama} tidak mencukupi untuk checkout.`
        };
      }
    }

    const transaksiItems: TransaksiItem[] = [];
    let totalHarga = 0;
    let totalKeuntungan = 0;

    for (const item of cartItems) {
      this.produkService.kurangiStok(item.produk.id, item.jumlah);
      const itemProfit = (item.produk.hargaJual - item.produk.hargaBeli) * item.jumlah;

      transaksiItems.push({
        produkId: item.produk.id,
        namaProduk: item.produk.nama,
        hargaBeli: item.produk.hargaBeli,
        hargaJual: item.produk.hargaJual,
        jumlah: item.jumlah,
        subtotal: item.subtotal
      });

      totalHarga += item.subtotal;
      totalKeuntungan += itemProfit;
    }

    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const trxCount = this.riwayatTransaksi.length + 1;
    const invoiceId = `TRX-${todayStr}-${trxCount.toString().padStart(3, '0')}`;

    const selectedCabang =
      this.produkService.defaultCabangList.find(c => c.id === Number(cabangId)) || {
        id: 1,
        nama: 'Toko Makmur Jaya - Cabang Pusat (Rungkut)',
        alamat: 'Jl. Raya Kalirungkut No. 58, Surabaya'
      };

    const pelangganData: PelangganTransaksi = {
      nama: (pelangganInput?.nama || 'Pelanggan Umum').trim() || 'Pelanggan Umum',
      telepon: (pelangganInput?.telepon || '-').trim() || '-',
      alamat: (pelangganInput?.alamat || 'Pembelian Langsung di Kasir').trim() || 'Pembelian Langsung di Kasir'
    };

    const newTransaksi: Transaksi = {
      id: invoiceId,
      tanggal: new Date().toISOString(),
      pelanggan: pelangganData,
      cabang: {
        id: selectedCabang.id,
        nama: selectedCabang.nama,
        alamat: selectedCabang.alamat
      },
      items: transaksiItems,
      totalHarga: totalHarga,
      totalKeuntungan: totalKeuntungan,
      metodePembayaran: metodePembayaran
    };

    this.riwayatTransaksi.unshift(newTransaksi);
    await this.dexieService.putCachedTransaksi(newTransaksi);
    this.keranjangService.kosongkanKeranjang();

    if (!this.produkService.isSimulatedOffline && navigator.onLine) {
      try {
        await firstValueFrom(this.addTransaksiApi(newTransaksi));
        return {
          success: true,
          message: `Transaksi ${invoiceId} Berhasil disimpan ke Server!`,
          transaksi: newTransaksi,
          syncedToApi: true
        };
      } catch (err) {
        console.warn('Gagal kirim transaksi ke API, disimpan di IndexedDB untuk auto-sync:', err);
      }
    }

    await this.dexieService.addPendingSync('ADD_TRANSAKSI', newTransaksi);
    return {
      success: true,
      message: `Transaksi ${invoiceId} tersimpan di IndexedDB (Mode Offline) dan akan otomatis disinkronkan saat online!`,
      transaksi: newTransaksi,
      syncedToApi: false
    };
  }

  getRingkasanHariIni(): RingkasanDashboard {
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    const transaksiHariIni = this.riwayatTransaksi.filter(t => new Date(t.tanggal) >= todayStart);
    const sourceTransaksi = transaksiHariIni.length > 0 ? transaksiHariIni : this.riwayatTransaksi;

    const totalTransaksiHariIni = sourceTransaksi.length;
    const totalPenjualanHariIni = sourceTransaksi.reduce((sum, t) => sum + Number(t.totalHarga || 0), 0);
    const totalKeuntunganHariIni = sourceTransaksi.reduce((sum, t) => sum + Number(t.totalKeuntungan || 0), 0);

    const salesMap: { [nama: string]: number } = {};
    sourceTransaksi.forEach(t => {
      (t.items || []).forEach(item => {
        salesMap[item.namaProduk] = (salesMap[item.namaProduk] || 0) + Number(item.jumlah || 0);
      });
    });

    let produkTerlaris = '-';
    let maxQty = 0;
    Object.keys(salesMap).forEach(nama => {
      if (salesMap[nama] > maxQty) {
        maxQty = salesMap[nama];
        produkTerlaris = nama;
      }
    });

    const allProducts = this.produkService.getProduk();

    return {
      totalProduk: allProducts.length,
      totalTransaksiHariIni,
      totalPenjualanHariIni,
      totalKeuntunganHariIni,
      produkTerlaris,
      jumlahTerlaris: maxQty
    };
  }
}
