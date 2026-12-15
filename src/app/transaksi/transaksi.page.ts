import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { Transaksi, TransaksiService } from '../services/transaksi.service';

@Component({
  selector: 'app-transaksi',
  templateUrl: './transaksi.page.html',
  styleUrls: ['./transaksi.page.scss'],
  standalone: false,
})
export class TransaksiPage implements OnInit {
  listTransaksi: Transaksi[] = [];
  selectedTransaksi: Transaksi | null = null;
  isModalOpen: boolean = false;
  isLoading: boolean = false;
  errorMessage: string = '';
  isFromCache: boolean = false;

  constructor(
    private transaksiService: TransaksiService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.loadRiwayat();
  }

  ionViewWillEnter() {
    this.loadRiwayat();
  }

  async loadRiwayat() {
    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    const res = await this.transaksiService.loadTransaksiWithOfflineFallback();
    this.listTransaksi = res.data;
    this.isFromCache = res.fromCache;
    this.errorMessage = res.errorMessage;

    this.isLoading = false;
    this.cdr.markForCheck();
  }

  bukaDetail(trx: Transaksi) {
    this.selectedTransaksi = trx;
    this.isModalOpen = true;
    this.cdr.markForCheck();
  }

  tutupDetail() {
    this.isModalOpen = false;
    this.selectedTransaksi = null;
    this.cdr.markForCheck();
  }
}
