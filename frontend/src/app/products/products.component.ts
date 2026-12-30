import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { Product, ProductRequest, ProductService } from './product.service';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './products.component.html',
  styleUrl: './products.component.scss'
})
export class ProductsComponent implements OnInit {
  private readonly service = inject(ProductService);

  searchText = '';
  lookupCode = '';
  categoryFilter = 'All Categories';
  statusFilter = 'All Status';
  products: Product[] = [];
  lookupProduct: Product | null = null;
  isLoading = false;
  isSaving = false;
  errorMessage = '';
  successMessage = '';

  ngOnInit(): void { this.loadProducts(); }

  loadProducts(): void {
    this.isLoading = true;
    this.service.getAll()
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: data => this.products = data,
        error: e => this.handleError(e, 'Unable to load products.')
      });
  }

  lookup(): void {
    if (!this.lookupCode.trim()) {
      this.errorMessage = 'Enter a SKU or barcode.';
      return;
    }
    this.errorMessage = '';
    this.lookupProduct = null;
    this.service.lookup(this.lookupCode)
      .subscribe({
        next: product => this.lookupProduct = product,
        error: e => this.handleError(e, 'No matching product found.')
      });
  }

  onBarcodeKey(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.lookup();
    }
  }

  get categories(): string[] {
    return [...new Set(this.products.map(p => p.category).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));
  }

  get filteredProducts(): Product[] {
    const q = this.searchText.trim().toLowerCase();
    return this.products.filter(p =>
      (!q || [p.name, p.sku, p.barcode ?? '', p.category]
        .some(v => v.toLowerCase().includes(q))) &&
      (this.categoryFilter === 'All Categories' || p.category === this.categoryFilter) &&
      (this.statusFilter === 'All Status' ||
        (this.statusFilter === 'Active' && p.active) ||
        (this.statusFilter === 'Inactive' && !p.active))
    );
  }

  get activeCount(): number { return this.products.filter(p => p.active).length; }
  get inactiveCount(): number { return this.products.filter(p => !p.active).length; }
  get categoryCount(): number { return this.categories.length; }
  get selectedCategoryCount(): number {
    return this.categoryFilter === 'All Categories' ? this.products.length :
      this.products.filter(p => p.category === this.categoryFilter).length;
  }

  clearFilters(): void {
    this.searchText = '';
    this.categoryFilter = 'All Categories';
    this.statusFilter = 'All Status';
  }
  clearCategoryFilter(): void { this.categoryFilter = 'All Categories'; }

  addProduct(): void {
    const name = window.prompt('Product name:');
    if (!name?.trim()) return;
    const sku = window.prompt('Unique SKU:');
    if (!sku?.trim()) return;
    const barcode = window.prompt('Barcode (optional):') || '';
    const category = window.prompt('Category:', 'Accessories');
    if (!category?.trim()) return;
    const cost = Number(window.prompt('Cost price:', '0'));
    const selling = Number(window.prompt('Selling price:', '0'));
    const stock = Number(window.prompt('Stock quantity:', '0'));
    if (![cost, selling, stock].every(Number.isFinite) ||
        !Number.isInteger(stock) || cost < 0 || selling < 0 || stock < 0) {
      window.alert('Enter valid non-negative prices and stock.');
      return;
    }
    const request: ProductRequest = {
      name: name.trim(), sku: sku.trim(), barcode: barcode.trim() || null,
      category: category.trim(), cost, selling, stock,
      active: true, icon: '📦'
    };
    this.isSaving = true;
    this.service.create(request).pipe(finalize(() => this.isSaving = false))
      .subscribe({
        next: p => {
          this.products = [p, ...this.products];
          this.successMessage = 'Product created successfully.';
        },
        error: e => this.handleError(e, 'Unable to create product.')
      });
  }

  editProduct(p: Product): void {
    const name = window.prompt('Edit product name:', p.name);
    if (!name?.trim()) return;
    const sku = window.prompt('Edit SKU:', p.sku);
    if (!sku?.trim()) return;
    const barcode = window.prompt('Edit barcode (optional):', p.barcode ?? '');
    const request: ProductRequest = {
      name: name.trim(), sku: sku.trim(), barcode: barcode?.trim() || null,
      category: p.category, cost: p.cost, selling: p.selling,
      stock: p.stock, active: p.active, icon: p.icon || '📦'
    };
    this.isSaving = true;
    this.service.update(p.id, request).pipe(finalize(() => this.isSaving = false))
      .subscribe({
        next: updated => {
          this.products = this.products.map(x => x.id === updated.id ? updated : x);
          this.successMessage = 'Product updated successfully.';
        },
        error: e => this.handleError(e, 'Unable to update product.')
      });
  }

  deleteProduct(p: Product): void {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    this.isSaving = true;
    this.service.delete(p.id).pipe(finalize(() => this.isSaving = false))
      .subscribe({
        next: () => {
          this.products = this.products.filter(x => x.id !== p.id);
          this.successMessage = 'Product deleted successfully.';
        },
        error: e => this.handleError(e, 'Unable to delete product.')
      });
  }

  locateProduct(p: Product): void {
    window.alert(`Product: ${p.name}\nSKU: ${p.sku}\nBarcode: ${p.barcode ?? 'Not assigned'}\nCategory: ${p.category}\nStock: ${p.stock}`);
  }

  formatPrice(v: number): string {
    return 'LKR ' + Number(v).toLocaleString('en-US');
  }

  private handleError(error: unknown, fallback: string): void {
    console.error('Product API error:', error);
    if (error instanceof HttpErrorResponse) {
      this.errorMessage = error.status === 401 || error.status === 403
        ? 'Authentication failed. Please log in again.'
        : error.status === 0
          ? 'Cannot connect to backend. Check the server.'
          : error.error?.message || fallback;
    } else {
      this.errorMessage = error instanceof Error ? error.message : fallback;
    }
  }
}
