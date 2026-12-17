import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

interface Product {
  id: number;
  name: string;
  sku: string;
  category: string;
  cost: number;
  selling: number;
  stock: number;
  active: boolean;
  icon: string;
}

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './products.component.html',
  styleUrl: './products.component.scss'
})
export class ProductsComponent {

  searchText = '';
  categoryFilter = 'All Categories';
  statusFilter = 'All Status';

  categories = [
    'Lighting',
    'Wiring',
    'Power Tools',
    'Switches',
    'Protection',
    'Accessories'
  ];

  products: Product[] = [
    { id: 1, name: 'LED Bulb 12W Cool White', sku: 'LED12W-001', category: 'Lighting', cost: 540, selling: 850, stock: 8, active: true, icon: '💡' },
    { id: 2, name: 'Copper Wire 2.5mm Roll', sku: 'CW25-001', category: 'Wiring', cost: 4150, selling: 5500, stock: 5, active: true, icon: '🧵' },
    { id: 3, name: 'Drill Bits Set (5 pcs)', sku: 'DB-SET-005', category: 'Power Tools', cost: 2150, selling: 3200, stock: 6, active: true, icon: '🛠️' },
    { id: 4, name: '1 Gang Wall Switch', sku: 'SW-1G-001', category: 'Switches', cost: 450, selling: 720, stock: 12, active: true, icon: '🔌' },
    { id: 5, name: 'Mini Circuit Breaker 20A', sku: 'MCB-20A-001', category: 'Protection', cost: 890, selling: 1350, stock: 32, active: true, icon: '⚡' },
    { id: 6, name: '13A Plug Top', sku: 'PLG-13A-008', category: 'Accessories', cost: 360, selling: 590, stock: 84, active: true, icon: '🔋' },
    { id: 7, name: 'LED Panel Light 24W', sku: 'LED24-002', category: 'Lighting', cost: 1800, selling: 2500, stock: 0, active: false, icon: '💡' },
    { id: 8, name: 'Electrical Insulation Tape', sku: 'TAPE-001', category: 'Accessories', cost: 120, selling: 200, stock: 45, active: true, icon: '📦' }
  ];

  get filteredProducts(): Product[] {
    return this.products.filter(product => {
      const search = this.searchText.toLowerCase();

      const matchesSearch =
        product.name.toLowerCase().includes(search) ||
        product.sku.toLowerCase().includes(search) ||
        product.category.toLowerCase().includes(search);

      const matchesCategory =
        this.categoryFilter === 'All Categories' ||
        product.category === this.categoryFilter;

      const matchesStatus =
        this.statusFilter === 'All Status' ||
        (this.statusFilter === 'Active' && product.active) ||
        (this.statusFilter === 'Inactive' && !product.active);

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }

  get activeCount(): number {
    return this.products.filter(p => p.active).length;
  }

  get inactiveCount(): number {
    return this.products.filter(p => !p.active).length;
  }

  get categoryCount(): number {
    return new Set(this.products.map(p => p.category)).size;
  }

  addProduct(): void {
    const name = window.prompt('Enter product name:');
    if (!name?.trim()) return;

    const sku = 'NEW-' + Date.now().toString().slice(-6);

    this.products.unshift({
      id: Date.now(),
      name: name.trim(),
      sku,
      category: 'Accessories',
      cost: 0,
      selling: 0,
      stock: 0,
      active: true,
      icon: '📦'
    });

    window.alert('Product added to the demo catalogue.');
  }

  editProduct(product: Product): void {
    const newName = window.prompt('Edit product name:', product.name);

    if (newName?.trim()) {
      product.name = newName.trim();
    }
  }

  locateProduct(product: Product): void {
    window.alert(
      'Product: ' + product.name +
      '\nSKU: ' + product.sku +
      '\nStock: ' + product.stock
    );
  }

  formatPrice(value: number): string {
    return 'LKR ' + value.toLocaleString('en-US');
  }
}
