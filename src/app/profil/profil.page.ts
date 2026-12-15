import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ThemeService } from '../services/theme.service';
import { CabangToko, ProdukService } from '../services/produk.service';
import { ToastController } from '@ionic/angular/lazy';

@Component({
  selector: 'app-profil',
  templateUrl: './profil.page.html',
  styleUrls: ['./profil.page.scss'],
  standalone: false,
})
export class ProfilPage implements OnInit {
  isDarkMode: boolean = false;
  cabangList: CabangToko[] = [];
  selectedCabangId: number = 1;

  constructor(
    private themeService: ThemeService,
    public produkService: ProdukService,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.cabangList = this.produkService.defaultCabangList;
    this.isDarkMode = this.themeService.isDark();
    this.selectedCabangId = this.themeService.getActiveCabangId();
  }

  ionViewWillEnter() {
    this.isDarkMode = this.themeService.isDark();
    this.selectedCabangId = this.themeService.getActiveCabangId();
  }

  async toggleDarkMode(event: any) {
    this.isDarkMode = event.detail.checked;
    this.themeService.setDarkMode(this.isDarkMode);
    const toast = await this.toastCtrl.create({
      message: this.isDarkMode
        ? 'Mode Gelap Aktif (tersimpan di LocalStorage)'
        : 'Mode Terang Aktif (tersimpan di LocalStorage)',
      duration: 1500,
      color: 'secondary'
    });
    await toast.present();
  }

  async onCabangChange() {
    this.themeService.setActiveCabangId(this.selectedCabangId);
    const toast = await this.toastCtrl.create({
      message: 'Preferensi cabang kasir aktif berhasil disimpan ke LocalStorage.',
      duration: 1600,
      color: 'success'
    });
    await toast.present();
  }

  async toggleOfflineSim(event: any) {
    const isOff = event.detail.checked;
    this.produkService.setSimulatedOffline(isOff);
    await this.produkService.loadProdukWithOfflineFallback();
    const toast = await this.toastCtrl.create({
      message: isOff
        ? 'Simulasi Mode Offline Aktif (Menggunakan Cache IndexedDB)'
        : 'Kembali Online (Menyinkronkan data ke REST API Server)',
      duration: 2000,
      color: isOff ? 'warning' : 'success'
    });
    await toast.present();
    this.cdr.markForCheck();
  }
}
