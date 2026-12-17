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

  private readonly productService = inject(ProductService);

  searchText = '';
  categoryFilter = 'All Categories';
  statusFilter = 'All Status';

  products: Product[] = [];

  isLoading = false;
  isSaving = false;

  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.productService.getAll()
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: products => {
          this.products = products;
        },
        error: error => {
          this.handleError(error, 'Unable to load products.');
        }
      });
  }

  get categories(): string[] {
    return [
      ...new Set(
        this.products
          .map(product => product.category?.trim())
          .filter((category): category is string => !!category)
      )
    ].sort((a, b) => a.localeCompare(b));
  }

  get filteredProducts(): Product[] {
    const search = this.searchText.trim().toLowerCase();

    return this.products.filter(product => {

      const matchesSearch =
        !search ||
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
    return this.products.filter(product => product.active).length;
  }

  get inactiveCount(): number {
    return this.products.filter(product => !product.active).length;
  }

  get categoryCount(): number {
    return this.categories.length;
  }

  get selectedCategoryCount(): number {
    if (this.categoryFilter === 'All Categories') {
      return this.products.length;
    }

    return this.products.filter(
      product => product.category === this.categoryFilter
    ).length;
  }

  clearFilters(): void {
    this.searchText = '';
    this.categoryFilter = 'All Categories';
    this.statusFilter = 'All Status';
  }

  clearCategoryFilter(): void {
    this.categoryFilter = 'All Categories';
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

    if (
      !Number.isFinite(cost) ||
      !Number.isFinite(selling) ||
      !Number.isInteger(stock) ||
      cost < 0 ||
      selling < 0 ||
      stock < 0
    ) {
      window.alert('Enter valid non-negative prices and stock.');
      return;
    }

    const request: ProductRequest = {
      name: name.trim(),
      sku: sku.trim(),
      category: category.trim(),
      cost,
      selling,
      stock,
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
        error: error => {
          this.handleError(error, 'Unable to create product.');
        }
      });
  }

  editProduct(product: Product): void {
    const newName = window.prompt(
      'Edit product name:',
      product.name
    );

    if (!newName?.trim()) return;

    const request: ProductRequest = {
      name: newName.trim(),
      sku: product.sku,
      category: product.category,
      cost: product.cost,
      selling: product.selling,
      stock: product.stock,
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
        error: error => {
          this.handleError(error, 'Unable to update product.');
        }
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
          this.products = this.products.filter(
            item => item.id !== product.id
          );

          this.successMessage = 'Product deleted successfully.';
        },
        error: error => {
          this.handleError(error, 'Unable to delete product.');
        }
      });
  }

  locateProduct(product: Product): void {
    window.alert(
      'Product: ' + product.name +
      '\nSKU: ' + product.sku +
      '\nCategory: ' + product.category +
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
        this.errorMessage =
          error.error?.message ||
          error.error?.detail ||
          fallback;
      }
      return;
    }

    this.errorMessage =
      error instanceof Error ? error.message : fallback;
  }
}
