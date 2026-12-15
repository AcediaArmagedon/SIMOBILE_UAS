import { Injectable } from '@angular/core';
import Dexie from 'dexie';
import { CabangToko, Produk } from './produk.service';

export interface PendingSyncItem {
  id?: number;
  type: 'ADD_PRODUK' | 'UPDATE_PRODUK' | 'DELETE_PRODUK' | 'ADD_TRANSAKSI';
  payload: any;
  timestamp: number;
}

@Injectable({
  providedIn: 'root'
})
export class DexieService extends Dexie {
  produkStore: Dexie.Table<Produk, number>;
  transaksiStore: Dexie.Table<any, string>;
  cabangStore: Dexie.Table<CabangToko, number>;
  pendingSyncStore: Dexie.Table<PendingSyncItem, number>;

  constructor() {
    super('SimobileDatabase');
    this.version(2).stores({
      produkStore: 'id, nama, kategori',
      transaksiStore: 'id, tanggal',
      cabangStore: 'id, nama',
      pendingSyncStore: '++id, type, timestamp'
    });
    this.produkStore = this.table('produkStore');
    this.transaksiStore = this.table('transaksiStore');
    this.cabangStore = this.table('cabangStore');
    this.pendingSyncStore = this.table('pendingSyncStore');
  }

  async saveProdukCache(produkList: Produk[]): Promise<void> {
    await this.produkStore.clear();
    if (produkList && produkList.length > 0) {
      await this.produkStore.bulkPut(produkList);
    }
  }

  async getAllCachedProduk(): Promise<Produk[]> {
    return this.produkStore.toArray();
  }

  async putCachedProduk(produk: Produk): Promise<void> {
    await this.produkStore.put(produk);
  }

  async removeCachedProduk(id: number): Promise<void> {
    await this.produkStore.delete(id);
  }

  async saveTransaksiCache(transaksiList: any[]): Promise<void> {
    await this.transaksiStore.clear();
    if (transaksiList && transaksiList.length > 0) {
      await this.transaksiStore.bulkPut(transaksiList);
    }
  }

  async getAllCachedTransaksi(): Promise<any[]> {
    return this.transaksiStore.toArray();
  }

  async putCachedTransaksi(trx: any): Promise<void> {
    await this.transaksiStore.put(trx);
  }

  async saveCabangCache(cabangList: CabangToko[]): Promise<void> {
    await this.cabangStore.clear();
    if (cabangList && cabangList.length > 0) {
      await this.cabangStore.bulkPut(cabangList);
    }
  }

  async getAllCachedCabang(): Promise<CabangToko[]> {
    return this.cabangStore.toArray();
  }

  async addPendingSync(
    type: 'ADD_PRODUK' | 'UPDATE_PRODUK' | 'DELETE_PRODUK' | 'ADD_TRANSAKSI',
    payload: any
  ): Promise<void> {
    await this.pendingSyncStore.add({
      type,
      payload,
      timestamp: Date.now()
    });
  }

  async getAllPendingSync(): Promise<PendingSyncItem[]> {
    return this.pendingSyncStore.orderBy('timestamp').toArray();
  }

  async removePendingSync(id: number): Promise<void> {
    await this.pendingSyncStore.delete(id);
  }

  async clearPendingSync(): Promise<void> {
    await this.pendingSyncStore.clear();
  }
}
