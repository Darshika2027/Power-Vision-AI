import { CommonModule } from '@angular/common';
import { finalize, timeout } from 'rxjs';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Supplier,
  SupplierRequest,
  SupplierService,
  SupplierStatus
} from './supplier.service';

@Component({
  selector: 'app-suppliers',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './suppliers.component.html',
  styleUrl: './suppliers.component.scss'
})
export class SuppliersComponent implements OnInit {
  private readonly supplierService = inject(SupplierService);

  suppliers: Supplier[] = [];
  searchTerm = '';
  selectedStatus: 'All Status' | SupplierStatus = 'All Status';

  loading = false;
  saving = false;
  deletingId: number | null = null;
  errorMessage = '';
  successMessage = '';

  showFormModal = false;
  showViewModal = false;
  isEditMode = false;
  selectedSupplier: Supplier | null = null;

  newSupplier: SupplierRequest = this.emptyForm();

  ngOnInit(): void {
    this.loadSuppliers();
  }

  private emptyForm(): SupplierRequest {
    return {
      name: '',
      location: '',
      telephone: '',
      email: '',
      address: '',
      products: 0,
      status: 'Active'
    };
  }

  get filteredSuppliers(): Supplier[] {
    const term = this.searchTerm.trim().toLowerCase();
    return this.suppliers.filter((supplier) => {
      const matchesSearch =
        !term ||
        supplier.name.toLowerCase().includes(term) ||
        supplier.location.toLowerCase().includes(term) ||
        supplier.telephone.toLowerCase().includes(term) ||
        (supplier.email ?? '').toLowerCase().includes(term);

      const matchesStatus =
        this.selectedStatus === 'All Status' ||
        supplier.status === this.selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }

  get activeCount(): number {
    return this.suppliers.filter((item) => item.status === 'Active').length;
  }

  get inactiveCount(): number {
    return this.suppliers.filter((item) => item.status === 'Inactive').length;
  }

  loadSuppliers(): void {
    this.loading = true;
    this.errorMessage = '';

    this.supplierService.getAll().pipe(
      timeout(15000),
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: (records) => {
        this.suppliers = records ?? [];
        this.loading = false;
      },
      error: (error: unknown) => {
        this.loading = false;
        this.errorMessage = this.getErrorMessage(error, 'Unable to load suppliers.');
      }
    });
  }

  onSearchChange(): void {
    // Filtering is performed locally against the currently loaded records.
    // The backend supports the same search parameters for future server paging.
  }

  openAddModal(): void {
    this.isEditMode = false;
    this.selectedSupplier = null;
    this.newSupplier = this.emptyForm();
    this.errorMessage = '';
    this.showFormModal = true;
  }

  openEditModal(supplier: Supplier): void {
    this.isEditMode = true;
    this.selectedSupplier = supplier;
    this.newSupplier = {
      name: supplier.name,
      location: supplier.location,
      telephone: supplier.telephone,
      email: supplier.email ?? '',
      address: supplier.address ?? '',
      products: supplier.products,
      status: supplier.status
    };
    this.errorMessage = '';
    this.showFormModal = true;
  }

  closeFormModal(): void {
    if (this.saving) return;
    this.showFormModal = false;
    this.selectedSupplier = null;
  }

  saveSupplier(): void {
    this.errorMessage = '';
    this.successMessage = '';

    const name = this.newSupplier.name.trim();
    const location = this.newSupplier.location.trim();
    const telephone = this.newSupplier.telephone.trim();
    const email = this.newSupplier.email.trim();
    const address = this.newSupplier.address.trim();
    const products = Number(this.newSupplier.products);

    if (!name || !location || !telephone) {
      this.errorMessage = 'Supplier name, location and telephone are required.';
      return;
    }
    if (name.length > 150 || location.length > 100 || telephone.length > 30) {
      this.errorMessage = 'One or more fields exceed the allowed length.';
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.errorMessage = 'Please enter a valid email address.';
      return;
    }
    if (email.length > 150 || address.length > 500) {
      this.errorMessage = 'Email or address is too long.';
      return;
    }
    if (!Number.isInteger(products) || products < 0) {
      this.errorMessage = 'Associated products must be a whole number equal to or greater than zero.';
      return;
    }

    const request: SupplierRequest = {
      name,
      location,
      telephone,
      email,
      address,
      products,
      status: this.newSupplier.status ?? 'Active'
    };

    this.saving = true;
    const request$ = this.isEditMode && this.selectedSupplier
      ? this.supplierService.update(this.selectedSupplier.id, request)
      : this.supplierService.create(request);

    request$.subscribe({
      next: () => {
        this.saving = false;
        this.showFormModal = false;
        this.successMessage = this.isEditMode
          ? 'Supplier updated successfully.'
          : 'Supplier added successfully.';
        this.selectedSupplier = null;
        this.loadSuppliers();
      },
      error: (error: unknown) => {
        this.saving = false;
        this.errorMessage = this.getErrorMessage(error, 'Unable to save supplier.');
      }
    });
  }

  viewSupplier(supplier: Supplier): void {
    this.selectedSupplier = supplier;
    this.showViewModal = true;
  }

  closeViewModal(): void {
    this.showViewModal = false;
    this.selectedSupplier = null;
  }

  editSelectedSupplier(): void {
    const supplier = this.selectedSupplier;
    if (!supplier) return;
    this.closeViewModal();
    this.openEditModal(supplier);
  }

  toggleStatus(supplier: Supplier): void {
    const nextStatus: SupplierStatus =
      supplier.status === 'Active' ? 'Inactive' : 'Active';

    this.errorMessage = '';
    this.successMessage = '';

    this.supplierService.changeStatus(supplier.id, nextStatus).subscribe({
      next: (updated) => {
        this.suppliers = this.suppliers.map((item) =>
          item.id === supplier.id ? updated : item
        );
        if (this.selectedSupplier?.id === supplier.id) {
          this.selectedSupplier = updated;
        }
        this.successMessage = `Supplier status changed to ${nextStatus}.`;
      },
      error: (error: unknown) => {
        this.errorMessage = this.getErrorMessage(error, 'Unable to change supplier status.');
      }
    });
  }

  deleteSupplier(supplier: Supplier): void {
    const confirmed = window.confirm(
      `Delete supplier "${supplier.name}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    this.deletingId = supplier.id;
    this.errorMessage = '';
    this.successMessage = '';

    this.supplierService.delete(supplier.id).subscribe({
      next: () => {
        this.deletingId = null;
        this.suppliers = this.suppliers.filter((item) => item.id !== supplier.id);
        if (this.selectedSupplier?.id === supplier.id) this.closeViewModal();
        this.successMessage = 'Supplier deleted successfully.';
      },
      error: (error: unknown) => {
        this.deletingId = null;
        this.errorMessage = this.getErrorMessage(error, 'Unable to delete supplier.');
      }
    });
  }

  clearMessages(): void {
    this.errorMessage = '';
    this.successMessage = '';
  }

  private getErrorMessage(error: unknown, fallback: string): string {
    const candidate = error as {
      error?: { message?: string; errors?: Record<string, string> };
      message?: string;
    };

    const validationErrors = candidate?.error?.errors;
    if (validationErrors && typeof validationErrors === 'object') {
      return Object.values(validationErrors).join(' ');
    }

    return candidate?.error?.message || candidate?.message || fallback;
  }
}

