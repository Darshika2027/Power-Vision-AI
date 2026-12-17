import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface Product {
  id: number;
  name: string;
  sku: string;
  category: string;
  cost: number;
  selling: number;
  stock: number;
  status: 'Active' | 'Inactive';
  icon: string;
}

@Component({
  selector: 'app-product-catalogue',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './product-catalogue.component.html',
  styleUrl: './product-catalogue.component.css'
})
export class ProductCatalogueComponent {

  searchText = '';
  selectedCategory = 'All Categories';
  selectedStatus = 'All Status';

  categories = [
    'Lighting',
    'Wiring',
    'Power Tools',
    'Switches',
    'Protection',
    'Accessories'
  ];

  products: Product[] = [
    { id: 1, name: 'LED Bulb 12W Cool White', sku: 'LED12W-001', category: 'Lighting', cost: 540, selling: 850, stock: 8, status: 'Active', icon: '💡' },
    { id: 2, name: 'Copper Wire 2.5mm Roll', sku: 'CW25-001', category: 'Wiring', cost: 4150, selling: 5500, stock: 5, status: 'Active', icon: '🧵' },
    { id: 3, name: 'Drill Bits Set (5 pcs)', sku: 'DB-SET-005', category: 'Power Tools', cost: 2150, selling: 3200, stock: 6, status: 'Active', icon: '🛠️' },
    { id: 4, name: '1 Gang Wall Switch', sku: 'SW-1G-001', category: 'Switches', cost: 450, selling: 720, stock: 12, status: 'Active', icon: '🔌' },
    { id: 5, name: 'Mini Circuit Breaker 20A', sku: 'MCB-20A-001', category: 'Protection', cost: 890, selling: 1350, stock: 32, status: 'Active', icon: '⚡' },
    { id: 6, name: '13A Plug Top', sku: 'PLG-13A-008', category: 'Accessories', cost: 360, selling: 590, stock: 84, status: 'Active', icon: '🔋' },
    { id: 7, name: 'LED Panel Light 24W', sku: 'LED24W-010', category: 'Lighting', cost: 1250, selling: 1800, stock: 0, status: 'Inactive', icon: '💡' },
    { id: 8, name: 'PVC Electrical Tape', sku: 'PVC-TAPE-001', category: 'Wiring', cost: 120, selling: 200, stock: 25, status: 'Active', icon: '📦' }
  ];

  get filteredProducts(): Product[] {
    const search = this.searchText.trim().toLowerCase();

    return this.products.filter(product => {
      const matchesSearch =
        !search ||
        product.name.toLowerCase().includes(search) ||
        product.sku.toLowerCase().includes(search) ||
        product.category.toLowerCase().includes(search);

      const matchesCategory =
        this.selectedCategory === 'All Categories' ||
        product.category === this.selectedCategory;

      const matchesStatus =
        this.selectedStatus === 'All Status' ||
        product.status === this.selectedStatus;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }

  get activeCount(): number {
    return this.products.filter(p => p.status === 'Active').length;
  }

  get inactiveCount(): number {
    return this.products.filter(p => p.status === 'Inactive').length;
  }

  clearFilters(): void {
    this.searchText = '';
    this.selectedCategory = 'All Categories';
    this.selectedStatus = 'All Status';
  }

  addProduct(): void {
    alert('Connect this action to your Product Registration feature.');
  }

  editProduct(product: Product): void {
    alert('Selected product: ' + product.name);
  }

  locateProduct(product: Product): void {
    alert('Locate product: ' + product.name);
  }

  aiSearch(): void {
    alert('AI Search integration is not connected yet.');
  }

  formatPrice(value: number): string {
    return 'LKR ' + value.toLocaleString('en-US');
  }
}
