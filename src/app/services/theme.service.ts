import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private isDarkMode = false;
  private activeCabangId = 1;

  constructor() {
    // Check saved preference or system theme in LocalStorage (Week 10)
    const savedTheme = localStorage.getItem('simobile_dark_mode');
    if (savedTheme !== null) {
      this.isDarkMode = savedTheme === 'true';
    } else {
      this.isDarkMode = window.matchMedia('(prefers-color-scheme: dark)').matches;
    }

    const savedCabang = localStorage.getItem('simobile_cabang_aktif');
    if (savedCabang !== null) {
      this.activeCabangId = Number(savedCabang) || 1;
    }

    this.applyTheme();
  }

  isDark(): boolean {
    return this.isDarkMode;
  }

  toggleTheme(): boolean {
    this.isDarkMode = !this.isDarkMode;
    localStorage.setItem('simobile_dark_mode', this.isDarkMode.toString());
    this.applyTheme();
    return this.isDarkMode;
  }

  setDarkMode(isDark: boolean): void {
    this.isDarkMode = isDark;
    localStorage.setItem('simobile_dark_mode', this.isDarkMode.toString());
    this.applyTheme();
  }

  getActiveCabangId(): number {
    return this.activeCabangId;
  }

  setActiveCabangId(id: number): void {
    this.activeCabangId = Number(id) || 1;
    localStorage.setItem('simobile_cabang_aktif', this.activeCabangId.toString());
  }

  private applyTheme(): void {
    document.body.classList.toggle('dark', this.isDarkMode);
  }
}
