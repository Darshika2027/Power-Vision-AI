import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

interface SearchProduct {
  id: number; name: string; category: string; sku: string; rack: string;
  stock: number; price: number; icon: string; matchLabel: string; keywords: string[];
}

@Component({
  selector: 'app-ai-smart-search',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './ai-smart-search.component.html',
  styleUrl: './ai-smart-search.component.scss'
})
export class AiSmartSearchComponent {
  query = 'white light for a small room';
  searched = false;
  isSearching = false;
  message = '';
  activeQuery = '';

  readonly suggestions = ['12 watt cool white lamp', 'socket switch for home', 'drill spare bits', '2.5 mm cable'];

  private readonly sampleProducts: SearchProduct[] = [
    { id: 1, name: 'LED Bulb 12W Cool White', category: 'Lighting', sku: 'LED12W-001', rack: 'A-03', stock: 8, price: 850, icon: '💡', matchLabel: 'Top sample match', keywords: ['white','light','lamp','bulb','led','12 watt','room','cool white'] },
    { id: 2, name: 'Mini Circuit Breaker 20A', category: 'Protection', sku: 'MCB-20A-001', rack: 'D-05', stock: 32, price: 1350, icon: '⚡', matchLabel: 'Related item', keywords: ['breaker','circuit','mcb','20a','protection','electric'] },
    { id: 3, name: '1 Gang Wall Switch', category: 'Switches', sku: 'SW-1G-001', rack: 'A-07', stock: 12, price: 720, icon: '🔌', matchLabel: 'Related item', keywords: ['switch','socket','wall','gang','home'] },
    { id: 4, name: 'PVC Insulated Cable 2.5mm', category: 'Cables', sku: 'CBL-25-004', rack: 'B-02', stock: 45, price: 285, icon: '〰️', matchLabel: 'Related item', keywords: ['cable','wire','2.5','2.5mm','wiring'] },
    { id: 5, name: 'Cordless Drill Bit Set', category: 'Power Tools', sku: 'DR-BIT-010', rack: 'C-04', stock: 6, price: 2450, icon: '🛠️', matchLabel: 'Related item', keywords: ['drill','bit','spare','tool','drill bits'] }
  ];

  results: SearchProduct[] = [];

  search(): void {
    const term = this.query.trim().toLowerCase();
    if (!term) { this.message = 'Enter a product name, SKU, barcode or description to search.'; this.searched = false; this.results = []; return; }
    this.isSearching = true;
    this.message = '';
    this.activeQuery = this.query.trim();
    const words = term.split(/[\s,.-]+/).filter(Boolean);
    this.results = this.sampleProducts
      .map(product => {
        const searchable = [product.name, product.category, product.sku, product.rack, ...product.keywords].join(' ').toLowerCase();
        return { product, score: words.reduce((n, word) => n + (searchable.includes(word) ? 1 : 0), 0) };
      })
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((item, index) => ({ ...item.product, matchLabel: index === 0 ? 'Top sample match' : 'Related item' }));
    this.searched = true;
    if (!this.results.length) this.message = 'No sample products matched. Try a product name, SKU or a suggested search.';
    this.isSearching = false;
  }

  useSuggestion(value: string): void { this.query = value; this.search(); }
  clearSearch(): void { this.query = ''; this.results = []; this.searched = false; this.activeQuery = ''; this.message = ''; }
  showLocation(product: SearchProduct): void { this.message = `${product.name} — sample rack location: ${product.rack}. Live rack data is not connected.`; }
  formatPrice(value: number): string { return 'LKR ' + value.toLocaleString('en-US'); }
  trackById(_index: number, product: SearchProduct): number { return product.id; }
}
