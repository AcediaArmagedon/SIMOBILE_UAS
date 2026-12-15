import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular/lazy';
import { firstValueFrom } from 'rxjs';
import { Produk, ProdukService } from '../services/produk.service';
import { KeranjangService } from '../services/keranjang.service';

@Component({
  selector: 'app-produk-detail',
  templateUrl: './produk-detail.page.html',
  styleUrls: ['./produk-detail.page.scss'],
  standalone: false,
})
export class ProdukDetailPage implements OnInit {
  produk: Produk | undefined;
  defaultImage: string = '';
  jumlahBeli: number = 1;
  isLoading: boolean = false;
  errorMessage: string = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private produkService: ProdukService,
    private keranjangService: KeranjangService,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.defaultImage = this.produkService.DEFAULT_IMAGE;
    this.loadProduk();
  }

  ionViewWillEnter() {
    this.loadProduk();
  }

  async loadProduk() {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) return;
    const id = parseInt(idParam, 10);

    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    if (!this.produkService.isSimulatedOffline && navigator.onLine) {
      try {
        const apiProd = await firstValueFrom(this.produkService.produkDetailApi(id));
        if (apiProd && apiProd.id) {
          this.produk = {
            ...apiProd,
            id: Number(apiProd.id),
            hargaBeli: Number(apiProd.hargaBeli),
            hargaJual: Number(apiProd.hargaJual),
            stok: Number(apiProd.stok)
          };
          this.isLoading = false;
          this.cdr.markForCheck();
          return;
        }
      } catch (err) {
        this.errorMessage = 'Tidak dapat mengambil detail dari REST API. Menampilkan data dari cache IndexedDB.';
      }
    } else {
      this.errorMessage = 'Mode Offline: Menampilkan detail produk dari cache IndexedDB.';
    }

    await this.produkService.loadProdukWithOfflineFallback();
    this.produk = this.produkService.getProdukById(id);
    this.isLoading = false;
    this.cdr.markForCheck();
  }

  get profitPerUnit(): number {
    if (!this.produk) return 0;
    return this.produk.hargaJual - this.produk.hargaBeli;
  }

  get profitPercentage(): number {
    if (!this.produk || this.produk.hargaBeli === 0) return 0;
    return (this.profitPerUnit / this.produk.hargaBeli) * 100;
  }

  tambahQty() {
    if (this.produk && this.jumlahBeli < this.produk.stok) {
      this.jumlahBeli++;
    }
  }

  kurangiQty() {
    if (this.jumlahBeli > 1) {
      this.jumlahBeli--;
    }
  }

  async tambahKeKeranjang() {
    if (!this.produk) return;
    const res = this.keranjangService.tambahKeKeranjang(this.produk, this.jumlahBeli);
    const toast = await this.toastCtrl.create({
      message: res.message,
      duration: 1800,
      position: 'bottom',
      color: res.success ? 'success' : 'danger'
    });
    await toast.present();
    if (res.success) {
      this.router.navigate(['/keranjang']);
    }
  }

  editProduk() {
    if (this.produk) {
      this.router.navigate(['/produk-form', this.produk.id]);
    }
  }

  async konfirmasiHapusProduk() {
    if (!this.produk) return;
    const alert = await this.alertCtrl.create({
      header: 'Hapus Produk',
      message: `Apakah Anda yakin ingin menghapus "${this.produk.nama}" dari server?`,
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Hapus',
          role: 'destructive',
          handler: async () => {
            if (!this.produk) return;
            this.isLoading = true;
            this.cdr.markForCheck();
            const res = await this.produkService.hapusProduk(this.produk.id);
            this.isLoading = false;
            this.cdr.markForCheck();
            if (res.success) {
              const toast = await this.toastCtrl.create({
                message: 'Produk berhasil dihapus.',
                duration: 1800,
                color: 'success'
              });
              await toast.present();
              this.router.navigate(['/produk']);
            }
          }
        }
      ]
    });
    await alert.present();
  }
}
