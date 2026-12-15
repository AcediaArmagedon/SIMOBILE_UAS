import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ToastController } from '@ionic/angular/lazy';
import { defineCustomElements } from '@ionic/pwa-elements/loader';
import { addIcons } from 'ionicons';
import {
  add,
  addCircleOutline,
  alertCircleOutline,
  calculatorOutline,
  callOutline,
  cameraOutline,
  cartOutline,
  cashOutline,
  checkmarkCircle,
  checkmarkCircleOutline,
  checkmarkDoneOutline,
  cloudDoneOutline,
  cloudOfflineOutline,
  codeSlashOutline,
  createOutline,
  cubeOutline,
  flashOutline,
  gitBranchOutline,
  gridOutline,
  informationCircleOutline,
  locationOutline,
  mapOutline,
  moonOutline,
  personCircleOutline,
  personOutline,
  receiptOutline,
  refreshOutline,
  remove,
  saveOutline,
  schoolOutline,
  searchOutline,
  serverOutline,
  statsChartOutline,
  storefront,
  storefrontOutline,
  syncOutline,
  timeOutline,
  trashOutline,
  trendingUpOutline,
  trophyOutline,
  warningOutline
} from 'ionicons/icons';
import { ThemeService } from './services/theme.service';
import { KeranjangService } from './services/keranjang.service';
import { ProdukService } from './services/produk.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent implements OnInit {
  isDarkMode = false;
  showSplashScreen = true;
  showOfflineFallbackPage = false;

  constructor(
    public themeService: ThemeService,
    public keranjangService: KeranjangService,
    public produkService: ProdukService,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef
  ) {
    // Register seluruh Ionicons agar bebas warning dan tetap tampil saat 100% offline
    addIcons({
      'add': add,
      'add-circle-outline': addCircleOutline,
      'alert-circle-outline': alertCircleOutline,
      'calculator-outline': calculatorOutline,
      'call-outline': callOutline,
      'camera-outline': cameraOutline,
      'cart-outline': cartOutline,
      'cash-outline': cashOutline,
      'checkmark-circle': checkmarkCircle,
      'checkmark-circle-outline': checkmarkCircleOutline,
      'checkmark-done-outline': checkmarkDoneOutline,
      'cloud-done-outline': cloudDoneOutline,
      'cloud-offline-outline': cloudOfflineOutline,
      'code-slash-outline': codeSlashOutline,
      'create-outline': createOutline,
      'cube-outline': cubeOutline,
      'flash-outline': flashOutline,
      'git-branch-outline': gitBranchOutline,
      'grid-outline': gridOutline,
      'information-circle-outline': informationCircleOutline,
      'location-outline': locationOutline,
      'map-outline': mapOutline,
      'moon-outline': moonOutline,
      'person-circle-outline': personCircleOutline,
      'person-outline': personOutline,
      'receipt-outline': receiptOutline,
      'refresh-outline': refreshOutline,
      'remove': remove,
      'save-outline': saveOutline,
      'school-outline': schoolOutline,
      'search-outline': searchOutline,
      'server-outline': serverOutline,
      'stats-chart-outline': statsChartOutline,
      'storefront': storefront,
      'storefront-outline': storefrontOutline,
      'sync-outline': syncOutline,
      'time-outline': timeOutline,
      'trash-outline': trashOutline,
      'trending-up-outline': trendingUpOutline,
      'trophy-outline': trophyOutline,
      'warning-outline': warningOutline
    });

    // Week 10 Slide 22: Enable Capacitor Camera PWA Web Component
    defineCustomElements(window);
  }

  ngOnInit() {
    this.isDarkMode = this.themeService.isDark();

    // Ketentuan #7 Soal UAS: Splash Screen saat aplikasi dibuka
    setTimeout(() => {
      this.showSplashScreen = false;
      if (!navigator.onLine) {
        this.showOfflineFallbackPage = true;
      }
      this.cdr.markForCheck();
    }, 1500);

    // Notifikasi otomatis saat koneksi kembali tersedia & sinkronisasi selesai
    this.produkService.syncCompleted$.subscribe(async (msg) => {
      const toast = await this.toastCtrl.create({
        message: msg,
        duration: 3000,
        color: 'success',
        position: 'top',
        icon: 'cloud-done-outline'
      });
      await toast.present();
      this.cdr.markForCheck();
    });
  }

  toggleDarkMode(event: any) {
    this.isDarkMode = event.detail.checked;
    this.themeService.setDarkMode(this.isDarkMode);
  }

  async toggleSimulatedOffline(event: any) {
    const isOff = event.detail.checked;
    this.produkService.setSimulatedOffline(isOff);
    await this.produkService.loadProdukWithOfflineFallback();
    const toast = await this.toastCtrl.create({
      message: isOff
        ? 'Mode Offline Diaktifkan: Menggunakan cache IndexedDB lokal.'
        : 'Mode Online Diaktifkan: Menyinkronkan data dengan REST API Server...',
      duration: 2200,
      color: isOff ? 'warning' : 'success',
      position: 'top'
    });
    await toast.present();
    this.cdr.markForCheck();
  }

  bukaHalamanFallbackOffline() {
    this.showOfflineFallbackPage = true;
    this.cdr.markForCheck();
  }

  lanjutKeModeOfflineCache() {
    this.showOfflineFallbackPage = false;
    this.cdr.markForCheck();
  }

  async cobaHubungkanUlang() {
    this.produkService.setSimulatedOffline(false);
    const res = await this.produkService.loadProdukWithOfflineFallback();
    if (!res.fromCache) {
      this.showOfflineFallbackPage = false;
      const toast = await this.toastCtrl.create({
        message: 'Terhubung kembali ke Server REST API!',
        duration: 2000,
        color: 'success'
      });
      await toast.present();
    } else {
      const toast = await this.toastCtrl.create({
        message: 'Masih offline. Membuka aplikasi menggunakan cache IndexedDB.',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
      this.showOfflineFallbackPage = false;
    }
    this.cdr.markForCheck();
  }

  get totalItemsKeranjang(): number {
    return this.keranjangService.hitungJumlahItem();
  }
}
