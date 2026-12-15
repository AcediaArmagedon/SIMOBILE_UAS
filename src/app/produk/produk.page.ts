import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ToastController } from '@ionic/angular/lazy';
import { Produk, ProdukService } from '../services/produk.service';
import { KeranjangService } from '../services/keranjang.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-produk',
  templateUrl: './produk.page.html',
  styleUrls: ['./produk.page.scss'],
  standalone: false,
})
export class ProdukPage implements OnInit {
  searchQuery: string = '';
  selectedKategori: string = 'Semua';
  kategoriList: string[] = [];
  listProduk: Produk[] = [];
  defaultImage: string = '';

  isLoading: boolean = false;
  errorMessage: string = '';
  isFromCache: boolean = false;

  constructor(
    public produkService: ProdukService,
    private keranjangService: KeranjangService,
    private toastCtrl: ToastController,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.defaultImage = this.produkService.DEFAULT_IMAGE;
    this.refreshProdukFromApi();
  }

  ionViewWillEnter() {
    this.refreshProdukFromApi();
  }

  async refreshProdukFromApi() {
    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    const res = await this.produkService.loadProdukWithOfflineFallback();
    this.isFromCache = res.fromCache;
    this.errorMessage = res.errorMessage;
    this.kategoriList = this.produkService.getKategoriList();
    this.filterProdukLocal();

    this.isLoading = false;
    this.cdr.markForCheck();
  }

  filterProdukLocal() {
    this.listProduk = this.produkService.searchProduk(this.searchQuery, this.selectedKategori);
    this.cdr.markForCheck();
  }

  onSearchChange() {
    this.filterProdukLocal();
  }

  onKategoriChange(kategori: string) {
    this.selectedKategori = kategori;
    this.filterProdukLocal();
  }

  async tambahKeKeranjang(produk: Produk, event?: Event) {
    if (event) {
      event.stopPropagation();
    }
    const res = this.keranjangService.tambahKeKeranjang(produk, 1);

    const toast = await this.toastCtrl.create({
      message: res.message,
      duration: 1800,
      position: 'bottom',
      color: res.success ? 'success' : 'danger',
      buttons: [{ text: 'OK', role: 'cancel' }]
    });
    await toast.present();
  }

  bukaDetail(id: number) {
    this.router.navigate(['/produk-detail', id]);
  }

  editProduk(id: number, event?: Event) {
    if (event) {
      event.stopPropagation();
    }
    this.router.navigate(['/produk-form', id]);
  }

  async hapusProduk(id: number, event?: Event) {
    if (event) {
      event.stopPropagation();
    }
    this.isLoading = true;
    this.cdr.markForCheck();

    const res = await this.produkService.hapusProduk(id);
    this.isLoading = false;

    if (res.success) {
      this.kategoriList = this.produkService.getKategoriList();
      this.filterProdukLocal();
      const toast = await this.toastCtrl.create({
        message: res.syncedToApi
          ? 'Produk berhasil dihapus dari Server REST API & IndexedDB.'
          : 'Produk dihapus dari cache IndexedDB (akan disinkronkan ke server saat online).',
        duration: 2000,
        color: res.syncedToApi ? 'success' : 'warning'
      });
      await toast.present();
    }
    this.cdr.markForCheck();
  }
}
