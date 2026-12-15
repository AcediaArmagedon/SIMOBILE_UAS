import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular/lazy';
import { CartItem, KeranjangService, PelangganDraft } from '../services/keranjang.service';
import { TransaksiService } from '../services/transaksi.service';
import { CabangToko, ProdukService } from '../services/produk.service';
import { ThemeService } from '../services/theme.service';

@Component({
  selector: 'app-keranjang',
  templateUrl: './keranjang.page.html',
  styleUrls: ['./keranjang.page.scss'],
  standalone: false,
})
export class KeranjangPage implements OnInit {
  cartItems: CartItem[] = [];
  metodePembayaran: string = 'Tunai';
  pelanggan: PelangganDraft = {
    nama: 'Pelanggan Umum',
    telepon: '-',
    alamat: 'Pembelian Langsung di Kasir'
  };
  cabangList: CabangToko[] = [];
  selectedCabangId: number = 1;
  defaultImage: string = '';
  isSubmitting: boolean = false;
  errorMessage: string = '';

  constructor(
    private keranjangService: KeranjangService,
    private transaksiService: TransaksiService,
    private produkService: ProdukService,
    private themeService: ThemeService,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.defaultImage = this.produkService.DEFAULT_IMAGE;
    this.cabangList = this.produkService.defaultCabangList;
    this.loadCart();
  }

  ionViewWillEnter() {
    this.loadCart();
  }

  loadCart() {
    this.cartItems = this.keranjangService.getKeranjang();
    this.pelanggan = this.keranjangService.getPelangganDraft();
    this.metodePembayaran = this.keranjangService.getMetodePembayaran();
    this.selectedCabangId = this.themeService.getActiveCabangId();
    this.cdr.markForCheck();
  }

  onPelangganChange() {
    this.keranjangService.setPelangganDraft(this.pelanggan);
  }

  onMetodeChange() {
    this.keranjangService.setMetodePembayaran(this.metodePembayaran);
  }

  onCabangChange() {
    this.themeService.setActiveCabangId(this.selectedCabangId);
  }

  get totalBelanja(): number {
    return this.keranjangService.hitungTotal();
  }

  get totalKeuntungan(): number {
    return this.keranjangService.hitungTotalKeuntungan();
  }

  tambahItem(produkId: number) {
    const item = this.cartItems.find(i => i.produk.id === produkId);
    if (item) {
      const p = this.produkService.getProdukById(produkId) || item.produk;
      const res = this.keranjangService.tambahKeKeranjang(p, 1);
      if (!res.success) {
        this.showToast(res.message, 'warning');
      }
      this.loadCart();
    }
  }

  kurangiItem(produkId: number) {
    this.keranjangService.kurangiJumlah(produkId);
    this.loadCart();
  }

  hapusItem(produkId: number) {
    this.keranjangService.hapusItem(produkId);
    this.loadCart();
    this.showToast('Item berhasil dihapus dari keranjang (LocalStorage diperbarui)', 'light');
  }

  kosongkanKeranjang() {
    this.keranjangService.kosongkanKeranjang();
    this.loadCart();
  }

  async konfirmasiCheckout() {
    if (this.cartItems.length === 0) {
      this.showToast('Keranjang masih kosong!', 'warning');
      return;
    }

    const alert = await this.alertCtrl.create({
      header: 'Konfirmasi Transaksi',
      subHeader: `Total Belanja: Rp ${this.totalBelanja.toLocaleString('id-ID')}`,
      message: `Pelanggan: ${this.pelanggan.nama}\nMetode: ${this.metodePembayaran}\n\nApakah Anda yakin ingin memproses transaksi ini ke Server?`,
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Bayar & Checkout',
          handler: () => {
            this.eksekusiCheckout();
          }
        }
      ]
    });
    await alert.present();
  }

  private async eksekusiCheckout() {
    this.isSubmitting = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    const res = await this.transaksiService.prosesCheckout(
      this.metodePembayaran,
      this.pelanggan,
      this.selectedCabangId
    );

    this.isSubmitting = false;
    this.cdr.markForCheck();

    if (res.success && res.transaksi) {
      const alert = await this.alertCtrl.create({
        header: 'Transaksi Berhasil!',
        subHeader: `No. Faktur: ${res.transaksi.id}`,
        message: `Pelanggan: ${res.transaksi.pelanggan.nama}\nCabang: ${res.transaksi.cabang.nama}\nTotal: Rp ${res.transaksi.totalHarga.toLocaleString('id-ID')}\n\n${res.message}`,
        buttons: [
          {
            text: 'Lihat Riwayat Struk',
            handler: () => {
              this.router.navigate(['/transaksi']);
            }
          }
        ]
      });
      await alert.present();
      this.loadCart();
    } else {
      this.errorMessage = res.message;
      this.showToast(res.message, 'danger');
    }
  }

  private async showToast(msg: string, color: string) {
    const toast = await this.toastCtrl.create({
      message: msg,
      duration: 1800,
      color: color
    });
    await toast.present();
  }
}
