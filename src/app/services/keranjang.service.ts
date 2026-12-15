import { Injectable } from '@angular/core';
import { Produk } from './produk.service';

export interface CartItem {
  produk: Produk;
  jumlah: number;
  subtotal: number;
}

export interface PelangganDraft {
  nama: string;
  telepon: string;
  alamat: string;
}

@Injectable({
  providedIn: 'root'
})
export class KeranjangService {
  private readonly CART_STORAGE_KEY = 'simobile_cart_items';
  private readonly PELANGGAN_STORAGE_KEY = 'simobile_cart_pelanggan';
  private readonly METODE_STORAGE_KEY = 'simobile_cart_metode';

  private items: CartItem[] = [];
  private pelangganDraft: PelangganDraft = {
    nama: 'Pelanggan Umum',
    telepon: '-',
    alamat: 'Pembelian Langsung di Kasir'
  };
  private metodePembayaran: string = 'Tunai';

  constructor() {
    this.loadFromLocalStorage();
  }

  // Week 10: Local Storage Persistence (ambil keranjang yang belum checkout saat aplikasi dibuka kembali)
  private loadFromLocalStorage(): void {
    try {
      const savedCart = localStorage.getItem(this.CART_STORAGE_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) {
          this.items = parsed;
        }
      }
      const savedPelanggan = localStorage.getItem(this.PELANGGAN_STORAGE_KEY);
      if (savedPelanggan) {
        this.pelangganDraft = JSON.parse(savedPelanggan);
      }
      const savedMetode = localStorage.getItem(this.METODE_STORAGE_KEY);
      if (savedMetode) {
        this.metodePembayaran = savedMetode;
      }
    } catch (err) {
      console.warn('Gagal memuat keranjang dari LocalStorage:', err);
    }
  }

  private saveToLocalStorage(): void {
    try {
      localStorage.setItem(this.CART_STORAGE_KEY, JSON.stringify(this.items));
    } catch (err) {
      console.warn('Gagal menyimpan keranjang ke LocalStorage:', err);
    }
  }

  getPelangganDraft(): PelangganDraft {
    return { ...this.pelangganDraft };
  }

  setPelangganDraft(draft: PelangganDraft): void {
    this.pelangganDraft = { ...draft };
    localStorage.setItem(this.PELANGGAN_STORAGE_KEY, JSON.stringify(this.pelangganDraft));
  }

  getMetodePembayaran(): string {
    return this.metodePembayaran;
  }

  setMetodePembayaran(metode: string): void {
    this.metodePembayaran = metode;
    localStorage.setItem(this.METODE_STORAGE_KEY, metode);
  }

  getKeranjang(): CartItem[] {
    return [...this.items];
  }

  tambahKeKeranjang(produk: Produk, jumlah: number = 1): { success: boolean; message: string } {
    if (produk.stok <= 0) {
      return { success: false, message: `Stok ${produk.nama} habis!` };
    }

    const index = this.items.findIndex(item => item.produk.id === produk.id);
    const existingQty = index !== -1 ? this.items[index].jumlah : 0;

    if (existingQty + jumlah > produk.stok) {
      return {
        success: false,
        message: `Stok tidak mencukupi! Sisa stok ${produk.nama}: ${produk.stok} unit.`
      };
    }

    if (index !== -1) {
      this.items[index].jumlah += jumlah;
      this.items[index].subtotal = this.items[index].jumlah * this.items[index].produk.hargaJual;
    } else {
      this.items.push({
        produk: { ...produk },
        jumlah: jumlah,
        subtotal: jumlah * produk.hargaJual
      });
    }

    this.saveToLocalStorage();
    return { success: true, message: `${produk.nama} berhasil ditambahkan ke keranjang (tersimpan di LocalStorage).` };
  }

  kurangiJumlah(produkId: number): void {
    const index = this.items.findIndex(item => item.produk.id === produkId);
    if (index !== -1) {
      if (this.items[index].jumlah > 1) {
        this.items[index].jumlah -= 1;
        this.items[index].subtotal = this.items[index].jumlah * this.items[index].produk.hargaJual;
      } else {
        this.items.splice(index, 1);
      }
      this.saveToLocalStorage();
    }
  }

  hapusItem(produkId: number): void {
    this.items = this.items.filter(item => item.produk.id !== produkId);
    this.saveToLocalStorage();
  }

  hitungTotal(): number {
    return this.items.reduce((total, item) => total + item.subtotal, 0);
  }

  hitungTotalKeuntungan(): number {
    return this.items.reduce((totalProfit, item) => {
      const profitPerItem = item.produk.hargaJual - item.produk.hargaBeli;
      return totalProfit + (profitPerItem * item.jumlah);
    }, 0);
  }

  hitungJumlahItem(): number {
    return this.items.reduce((total, item) => total + item.jumlah, 0);
  }

  kosongkanKeranjang(): void {
    this.items = [];
    localStorage.removeItem(this.CART_STORAGE_KEY);
  }
}
