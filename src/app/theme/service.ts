import { Injectable, inject } from '@angular/core';


const THEME_KEY = 'geotrace-theme';


@Injectable({ providedIn: 'root' })
export class ThemeService {
private root = document.documentElement;


constructor() {
const saved = localStorage.getItem(THEME_KEY) as 'light' | 'dark' | null;
if (saved) this.apply(saved);
else this.apply('light');
}


apply(mode: 'light' | 'dark') {
this.root.classList.remove('theme-light', 'theme-dark');
this.root.classList.add(mode === 'light' ? 'theme-light' : 'theme-dark');
localStorage.setItem(THEME_KEY, mode);
}


toggle() {
const isDark = this.root.classList.contains('theme-dark');
this.apply(isDark ? 'light' : 'dark');
}


current(): 'light' | 'dark' {
return this.root.classList.contains('theme-dark') ? 'dark' : 'light';
}
}