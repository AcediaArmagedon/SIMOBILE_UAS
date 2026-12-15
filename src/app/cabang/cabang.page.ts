import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import * as L from 'leaflet';
import { CabangToko, ProdukService } from '../services/produk.service';

@Component({
  selector: 'app-cabang',
  templateUrl: './cabang.page.html',
  styleUrls: ['./cabang.page.scss'],
  standalone: false,
})
export class CabangPage implements OnInit {
  map: any;
  cabangList: CabangToko[] = [];
  selectedCabang: CabangToko | null = null;
  markers: any[] = [];

  userLat: number = 0;
  userLon: number = 0;
  isLoading: boolean = false;
  errorMessage: string = '';

  constructor(
    private produkService: ProdukService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.loadCabangData();
  }

  ionViewDidEnter() {
    if (this.map) {
      setTimeout(() => {
        this.map.invalidateSize();
      }, 200);
    }
  }

  async loadCabangData() {
    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    const res = await this.produkService.loadCabangWithOfflineFallback();
    this.cabangList = res.data;
    this.errorMessage = res.errorMessage;
    this.selectedCabang = this.cabangList[0] || null;

    this.isLoading = false;
    this.cdr.markForCheck();

    setTimeout(() => {
      this.initializeMap();
      this.getCoordinates();
    }, 150);
  }

  // Week 14 Slide 7: Get user coordinates
  getCoordinates() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.userLat = position.coords.latitude;
          this.userLon = position.coords.longitude;
          this.cdr.markForCheck();
        },
        (error) => {
          console.warn('Error getting location:', error);
        }
      );
    }
  }

  // Week 14 Slide 15 & 18: Initialize Leaflet Map & Markers for each branch
  initializeMap() {
    const mapContainer = document.getElementById('map');
    if (!mapContainer) return;

    if (this.map) {
      this.map.remove();
    }

    const centerLat = this.selectedCabang ? this.selectedCabang.lat : -7.295;
    const centerLon = this.selectedCabang ? this.selectedCabang.lon : 112.755;

    this.map = L.map('map').setView([centerLat, centerLon], 12);

    const googleStreets = L.tileLayer(
      'http://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
      { maxZoom: 20, subdomains: ['mt0', 'mt1', 'mt2', 'mt3'] }
    );
    googleStreets.addTo(this.map);

    const markerIcon = L.icon({
      iconUrl: 'assets/icon/marker-toko.png',
      iconSize: [44, 44],
      iconAnchor: [22, 44],
      popupAnchor: [0, -40]
    });

    this.markers = [];

    for (const cabang of this.cabangList) {
      const popupHtml = `
        <div style="min-width: 195px; font-family: sans-serif;">
          <strong style="color: #2e7d32; font-size: 13px;">${cabang.nama}</strong><br/>
          <span style="font-size: 12px; color: #333;"><b>Alamat:</b> ${cabang.alamat}</span><br/>
          <span style="font-size: 12px; color: #f57f17;"><b>Jam Operasional:</b> ${cabang.jamOperasional}</span>
        </div>
      `;

      const marker = L.marker([cabang.lat, cabang.lon], { icon: markerIcon })
        .addTo(this.map)
        .bindPopup(popupHtml);

      marker.on('click', () => {
        this.selectedCabang = cabang;
        this.cdr.markForCheck();
      });

      this.markers.push({ id: cabang.id, marker });
    }

    if (this.markers.length > 0) {
      this.markers[0].marker.openPopup();
    }
  }

  fokusKeCabang(cabang: CabangToko) {
    this.selectedCabang = cabang;
    if (this.map) {
      this.map.flyTo([cabang.lat, cabang.lon], 15);
      const found = this.markers.find(m => m.id === cabang.id);
      if (found) {
        found.marker.openPopup();
      }
    }
    this.cdr.markForCheck();
  }
}
