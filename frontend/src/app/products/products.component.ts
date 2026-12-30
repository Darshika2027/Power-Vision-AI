import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { Product, ProductRequest, ProductService } from './product.service';
import { Supplier, SupplierService } from '../suppliers/supplier.service';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './products.component.html',
  styleUrl: './products.component.scss'
})
export class ProductsComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly supplierService = inject(SupplierService);

  searchText = '';
  barcodeSearchText = '';
  categoryFilter = 'All Categories';
  statusFilter = 'All Status';
  supplierFilter = 'All Suppliers';

  categories = [
    'Lighting', 'Wiring', 'Power Tools',
    'Switches', 'Protection', 'Accessories'
  ];

  products: Product[] = [];
  suppliers: Supplier[] = [];
  isLoading = false;
  isSaving = false;
  errorMessage = '';
  successMessage = '';
  barcodeLookupResults: Product[] | null = null;

  ngOnInit(): void {
    this.loadProducts();
    this.loadSuppliers();
  }

  loadProducts(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.barcodeLookupResults = null;

    this.productService.getAll()
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: products => this.products = products,
        error: error => this.handleError(error, 'Unable to load products.')
      });
  }

  loadSuppliers(): void {
    this.supplierService.getAll().subscribe({
      next: suppliers => this.suppliers = suppliers,
      error: error => {
        console.error('Supplier loading error:', error);
      }
    });
  }

  get filteredProducts(): Product[] {
    const source = this.barcodeLookupResults ?? this.products;
    const search = this.searchText.toLowerCase().trim();

    return source.filter(product => {
      const matchesSearch =
        product.name.toLowerCase().includes(search) ||
        product.sku.toLowerCase().includes(search) ||
        (product.barcode ?? '').toLowerCase().includes(search) ||
        (product.rackLocation ?? '').toLowerCase().includes(search) ||
        (product.supplierName ?? '').toLowerCase().includes(search) ||
        product.category.toLowerCase().includes(search);

      const matchesCategory =
        this.categoryFilter === 'All Categories' ||
        product.category === this.categoryFilter;

      const matchesStatus =
        this.statusFilter === 'All Status' ||
        (this.statusFilter === 'Active' && product.active) ||
        (this.statusFilter === 'Inactive' && !product.active);

      const matchesSupplier =
        this.supplierFilter === 'All Suppliers' ||
        String(product.supplierId) === this.supplierFilter;

      return matchesSearch && matchesCategory && matchesStatus && matchesSupplier;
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

  onSupplierFilterChange(): void {
    this.barcodeLookupResults = null;

    if (this.supplierFilter === 'All Suppliers') {
      this.loadProducts();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.productService.getBySupplier(Number(this.supplierFilter))
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: products => this.products = products,
        error: error => this.handleError(error, 'Unable to load supplier products.')
      });
  }

  lookupBarcode(): void {
    const barcode = this.barcodeSearchText.trim();

    if (!barcode) {
      this.errorMessage = 'Enter a barcode to search.';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.productService.getByBarcode(barcode)
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: products => {
          this.barcodeLookupResults = products;
          this.successMessage = products.length
            ? `${products.length} matching product(s) found.`
            : 'No product found for this barcode.';
        },
        error: error => this.handleError(error, 'Barcode lookup failed.')
      });
  }

  clearBarcodeLookup(): void {
    this.barcodeSearchText = '';
    this.barcodeLookupResults = null;
    this.successMessage = '';
    this.errorMessage = '';
  }

  addProduct(): void {
    const name = window.prompt('Enter product name:');
    if (!name?.trim()) return;

    const sku = window.prompt('Enter unique product SKU:');
    if (!sku?.trim()) return;

    const category = window.prompt('Enter category:', 'Accessories');
    if (!category?.trim()) return;

    const cost = Number(window.prompt('Enter cost price:', '0'));
    const selling = Number(window.prompt('Enter selling price:', '0'));
    const stock = Number(window.prompt('Enter stock quantity:', '0'));

    if (!Number.isFinite(cost) || !Number.isFinite(selling) ||
        !Number.isInteger(stock) || cost < 0 || selling < 0 || stock < 0) {
      window.alert('Enter valid non-negative prices and stock.');
      return;
    }

    const barcodeInput = window.prompt('Enter optional unique barcode:', '');
    const rackInput = window.prompt('Enter optional rack location:', '');
    const supplierInput = window.prompt(
      'Enter supplier ID (optional). Available IDs: ' +
      this.suppliers.map(s => `${s.id}=${s.name}`).join(', '),
      ''
    );

    const supplierId = supplierInput?.trim() ? Number(supplierInput) : null;

    if (supplierId !== null &&
        (!Number.isInteger(supplierId) || !this.suppliers.some(s => s.id === supplierId))) {
      window.alert('Invalid supplier ID.');
      return;
    }

    const request: ProductRequest = {
      name: name.trim(),
      sku: sku.trim(),
      category: category.trim(),
      cost,
      selling,
      stock,
      barcode: barcodeInput?.trim() || null,
      rackLocation: rackInput?.trim() || null,
      supplierId,
      active: true,
      icon: '📦'
    };

    this.isSaving = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.productService.create(request)
      .pipe(finalize(() => this.isSaving = false))
      .subscribe({
        next: product => {
          this.products = [product, ...this.products];
          this.successMessage = 'Product created successfully.';
        },
        error: error => this.handleError(error, 'Unable to create product.')
      });
  }

  editProduct(product: Product): void {
    const newName = window.prompt('Edit product name:', product.name);
    if (!newName?.trim()) return;

    const barcodeInput = window.prompt('Edit barcode (blank to clear):', product.barcode ?? '');
    const rackInput = window.prompt('Edit rack location (blank to clear):', product.rackLocation ?? '');
    const supplierInput = window.prompt(
      'Supplier ID (blank to remove). Available IDs: ' +
      this.suppliers.map(s => `${s.id}=${s.name}`).join(', '),
      product.supplierId === null ? '' : String(product.supplierId)
    );

    const supplierId = supplierInput?.trim() ? Number(supplierInput) : null;

    if (supplierId !== null &&
        (!Number.isInteger(supplierId) || !this.suppliers.some(s => s.id === supplierId))) {
      window.alert('Invalid supplier ID.');
      return;
    }

    const request: ProductRequest = {
      name: newName.trim(),
      sku: product.sku,
      category: product.category,
      cost: product.cost,
      selling: product.selling,
      stock: product.stock,
      barcode: barcodeInput?.trim() || null,
      rackLocation: rackInput?.trim() || null,
      supplierId,
      active: product.active,
      icon: product.icon || '📦'
    };

    this.isSaving = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.productService.update(product.id, request)
      .pipe(finalize(() => this.isSaving = false))
      .subscribe({
        next: updated => {
          this.products = this.products.map(item =>
            item.id === updated.id ? updated : item
          );
          this.successMessage = 'Product updated successfully.';
        },
        error: error => this.handleError(error, 'Unable to update product.')
      });
  }

  deleteProduct(product: Product): void {
    if (!window.confirm(`Delete "${product.name}"?`)) return;

    this.isSaving = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.productService.delete(product.id)
      .pipe(finalize(() => this.isSaving = false))
      .subscribe({
        next: () => {
          this.products = this.products.filter(item => item.id !== product.id);
          this.successMessage = 'Product deleted successfully.';
        },
        error: error => this.handleError(error, 'Unable to delete product.')
      });
  }

  locateProduct(product: Product): void {
    window.alert(
      'Product: ' + product.name +
      '\nSKU: ' + product.sku +
      '\nBarcode: ' + (product.barcode ?? 'Not assigned') +
      '\nSupplier: ' + (product.supplierName ?? 'Not assigned') +
      '\nRack: ' + (product.rackLocation ?? 'Not assigned') +
      '\nStock: ' + product.stock
    );
  }

  formatPrice(value: number): string {
    return 'LKR ' + Number(value).toLocaleString('en-US');
  }

  private handleError(error: unknown, fallback: string): void {
    console.error('Product API error:', error);

    if (error instanceof HttpErrorResponse) {
      if (error.status === 401 || error.status === 403) {
        this.errorMessage = 'Authentication failed. Please log in again.';
      } else if (error.status === 0) {
        this.errorMessage = 'Cannot connect to backend. Check the server.';
      } else {
        this.errorMessage = error.error?.message || error.error?.detail || fallback;
      }
      return;
    }

    this.errorMessage = error instanceof Error ? error.message : fallback;
  }
}