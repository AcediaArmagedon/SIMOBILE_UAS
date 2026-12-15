import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular/lazy';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { firstValueFrom } from 'rxjs';
import { ProdukService } from '../services/produk.service';

@Component({
  selector: 'app-produk-form',
  templateUrl: './produk-form.page.html',
  styleUrls: ['./produk-form.page.scss'],
  standalone: false,
})
export class ProdukFormPage implements OnInit {
  produkForm!: FormGroup;
  isEditMode: boolean = false;
  produkId: number | null = null;
  kategoriList: string[] = ['Sembako', 'Minuman', 'Makanan Ringan', 'Bumbu Dapur', 'Kebersihan', 'Lain-lain'];

  // Week 10 Slide 23-24: Camera Handling
  imageType: string = 'URL';
  base64: string = '';
  cameraErrorMessage: string = '';

  // Ketentuan Tambahan UAS: Loading Indicator & Error Message
  isSubmitting: boolean = false;
  apiErrorMessage: string = '';

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private produkService: ProdukService,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.initForm();
    this.checkEditMode();
  }

  initForm() {
    this.produkForm = this.fb.group({
      nama: ['', [Validators.required, Validators.minLength(3)]],
      kategori: ['Sembako', [Validators.required]],
      hargaBeli: [null, [Validators.required, Validators.min(1)]],
      hargaJual: [null, [Validators.required, Validators.min(1)]],
      stok: [0, [Validators.required, Validators.min(0)]],
      foto: [''],
      deskripsi: ['']
    });
  }

  async checkEditMode() {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.isEditMode = true;
      this.produkId = parseInt(idParam, 10);
      await this.produkService.loadProdukWithOfflineFallback();
      const existing = this.produkService.getProdukById(this.produkId);
      if (existing) {
        this.produkForm.patchValue({
          nama: existing.nama,
          kategori: existing.kategori,
          hargaBeli: existing.hargaBeli,
          hargaJual: existing.hargaJual,
          stok: existing.stok,
          foto: existing.foto,
          deskripsi: existing.deskripsi
        });
        if (existing.foto && existing.foto.startsWith('data:image')) {
          this.imageType = 'Camera';
          this.base64 = existing.foto;
        }
        this.cdr.markForCheck();
      }
    }
  }

  get f() {
    return this.produkForm.controls;
  }

  // Week 10 Slide 24 & Ketentuan #5 Soal UAS: Ambil Foto dari Kamera + Penanganan Izin Ditolak
  async captureImage() {
    this.cameraErrorMessage = '';
    this.cdr.markForCheck();
    try {
      // Pre-check izin kamera browser agar jika pengguna menekan "Block / Tolak" langsung tertangkap dengan jelas
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach(track => track.stop());
      }

      const image = await Camera.getPhoto({
        quality: 50,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
      });
      if (image && image.base64String) {
        const base64Image = 'data:image/png;base64,' + image.base64String;
        this.base64 = base64Image;
        this.produkForm.patchValue({ foto: base64Image });
        const toast = await this.toastCtrl.create({
          message: 'Foto produk berhasil diambil dari kamera!',
          duration: 1800,
          color: 'success',
          position: 'bottom'
        });
        await toast.present();
      }
    } catch (error: any) {
      console.warn('Camera permission denied or cancelled:', error);
      // Tutup modal pwa-camera jika masih menggantung di DOM
      const hangingModal = document.querySelector('pwa-camera-modal-instance');
      if (hangingModal && hangingModal.parentNode) {
        hangingModal.parentNode.removeChild(hangingModal);
      }

      const isPermissionDenied =
        error?.name === 'NotAllowedError' ||
        error?.name === 'PermissionDeniedError' ||
        String(error?.message || '').toLowerCase().includes('permission') ||
        String(error?.message || '').toLowerCase().includes('denied');

      this.cameraErrorMessage = isPermissionDenied
        ? 'Izin Akses Kamera Ditolak (Permission Denied): Pengguna menolak izin akses kamera pada perangkat/browser. Silakan izinkan akses kamera di pengaturan browser atau beralih ke opsi URL Gambar.'
        : 'Pengambilan foto kamera dibatalkan atau perangkat kamera tidak tersedia. Anda dapat mencoba lagi atau menggunakan opsi URL Gambar.';

      const alert = await this.alertCtrl.create({
        header: isPermissionDenied ? 'Izin Kamera Ditolak' : 'Kamera Dibatalkan',
        message: this.cameraErrorMessage,
        buttons: [
          {
            text: 'Gunakan URL Gambar',
            handler: () => {
              this.imageType = 'URL';
              this.cdr.markForCheck();
            }
          },
          { text: 'Tutup', role: 'cancel' }
        ]
      });
      await alert.present();
    }
    this.cdr.markForCheck();
  }

  async simpanProduk() {
    if (this.produkForm.invalid) {
      this.produkForm.markAllAsTouched();
      const toast = await this.toastCtrl.create({
        message: 'Mohon periksa kembali isian form yang masih salah/kosong!',
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
      return;
    }

    this.isSubmitting = true;
    this.apiErrorMessage = '';
    this.cdr.markForCheck();

    const formValues = { ...this.produkForm.value };

    // Week 10 Slide 31: Jika menggunakan Camera, upload base64 ke web service upload_image.php
    if (this.imageType === 'Camera' && this.base64) {
      formValues.foto = this.base64;
      if (!this.produkService.isSimulatedOffline && navigator.onLine) {
        try {
          const uploadRes = await firstValueFrom(
            this.produkService.uploadImage(formValues.nama, this.base64)
          );
          if (uploadRes && uploadRes.result === 'success' && uploadRes.url) {
            formValues.foto = uploadRes.url;
          }
        } catch (uploadErr) {
          console.warn('Upload foto ke server gagal, menyimpan foto base64 secara lokal:', uploadErr);
        }
      }
    }

    try {
      if (this.isEditMode && this.produkId) {
        const res = await this.produkService.updateProduk(this.produkId, formValues);
        this.isSubmitting = false;
        this.cdr.markForCheck();
        if (res.success) {
          const toast = await this.toastCtrl.create({
            message: res.syncedToApi
              ? `Produk "${formValues.nama}" berhasil diperbarui di Server REST API!`
              : `Server offline: Perubahan "${formValues.nama}" disimpan ke IndexedDB & akan disinkronkan otomatis saat online.`,
            duration: 2400,
            color: res.syncedToApi ? 'success' : 'warning'
          });
          await toast.present();
          this.router.navigate(['/produk']);
        }
      } else {
        const res = await this.produkService.tambahProduk(formValues);
        this.isSubmitting = false;
        this.cdr.markForCheck();
        const toast = await this.toastCtrl.create({
          message: res.syncedToApi
            ? `Produk "${res.produk.nama}" berhasil disimpan ke Server REST API!`
            : `Server offline: Produk "${res.produk.nama}" disimpan ke IndexedDB & akan otomatis disinkronkan saat online.`,
          duration: 2400,
          color: res.syncedToApi ? 'success' : 'warning'
        });
        await toast.present();
        this.router.navigate(['/produk']);
      }
    } catch (err: any) {
      this.isSubmitting = false;
      this.apiErrorMessage = 'Gagal menghubungi server REST API saat menyimpan produk.';
      this.cdr.markForCheck();
    }
  }
}
