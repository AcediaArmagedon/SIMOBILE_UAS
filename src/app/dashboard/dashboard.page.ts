import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { RingkasanDashboard, TransaksiService } from '../services/transaksi.service';
import { Produk, ProdukService } from '../services/produk.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.scss'],
  standalone: false,
})
export class DashboardPage implements OnInit {
  ringkasan!: RingkasanDashboard;
  produkStokHampirHabis: Produk[] = [];
  isLoading: boolean = false;
  errorMessage: string = '';
  isFromCache: boolean = false;

  constructor(
    private transaksiService: TransaksiService,
    public produkService: ProdukService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.loadDashboardData();
  }

  ionViewWillEnter() {
    this.loadDashboardData();
  }

  async loadDashboardData() {
    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    const prodRes = await this.produkService.loadProdukWithOfflineFallback();
    const trxRes = await this.transaksiService.loadTransaksiWithOfflineFallback();

    this.isFromCache = prodRes.fromCache || trxRes.fromCache;
    this.errorMessage = prodRes.errorMessage || trxRes.errorMessage;

    this.ringkasan = this.transaksiService.getRingkasanHariIni();
    const allProduk = this.produkService.getProduk();
    this.produkStokHampirHabis = allProduk.filter(p => p.stok <= 5);

    this.isLoading = false;
    this.cdr.markForCheck();
  }
}
