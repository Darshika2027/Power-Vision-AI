import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

interface Supplier {
  id: number;
  name: string;
  location: string;
  telephone: string;
  products: number;
  status: 'Active' | 'Inactive';
  email: string;
  address: string;
}

@Component({
  selector: 'app-suppliers',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './suppliers.component.html',
  styleUrl: './suppliers.component.scss'
})
export class SuppliersComponent {
  searchTerm = '';
  selectedStatus = 'All Status';

  showAddModal = false;
  showViewModal = false;
  selectedSupplier: Supplier | null = null;

  suppliers: Supplier[] = [
    {
      id: 1,
      name: 'ABC Electrical Distributors',
      location: 'Colombo',
      telephone: '077 456 7890',
      products: 41,
      status: 'Active',
      email: 'abc@example.com',
      address: 'Colombo, Sri Lanka'
    },
    {
      id: 2,
      name: 'Lanka Power Tools',
      location: 'Gampaha',
      telephone: '071 334 1220',
      products: 26,
      status: 'Active',
      email: 'lanka@example.com',
      address: 'Gampaha, Sri Lanka'
    },
    {
      id: 3,
      name: 'Southern Electrical Trading',
      location: 'Galle',
      telephone: '091 223 6700',
      products: 18,
      status: 'Active',
      email: 'southern@example.com',
      address: 'Galle, Sri Lanka'
    },
    {
      id: 4,
      name: 'Electro World Lanka',
      location: 'Matara',
      telephone: '071 644 8821',
      products: 33,
      status: 'Active',
      email: 'electro@example.com',
      address: 'Matara, Sri Lanka'
    },
    {
      id: 5,
      name: 'Premium Cable Company',
      location: 'Colombo',
      telephone: '011 299 8765',
      products: 14,
      status: 'Inactive',
      email: 'premium@example.com',
      address: 'Colombo, Sri Lanka'
    }
  ];

  newSupplier = {
    name: '',
    location: '',
    telephone: '',
    email: '',
    address: '',
    products: 0
  };

  get filteredSuppliers(): Supplier[] {
    const term = this.searchTerm.toLowerCase().trim();

    return this.suppliers.filter(supplier => {
      const matchesSearch =
        supplier.name.toLowerCase().includes(term) ||
        supplier.location.toLowerCase().includes(term);

      const matchesStatus =
        this.selectedStatus === 'All Status' ||
        supplier.status === this.selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }

  get activeCount(): number {
    return this.suppliers.filter(s => s.status === 'Active').length;
  }

  get inactiveCount(): number {
    return this.suppliers.filter(s => s.status === 'Inactive').length;
  }

  openAddModal(): void {
    this.newSupplier = {
      name: '',
      location: '',
      telephone: '',
      email: '',
      address: '',
      products: 0
    };
    this.showAddModal = true;
  }

  closeAddModal(): void {
    this.showAddModal = false;
  }

  addSupplier(): void {
    if (
      !this.newSupplier.name.trim() ||
      !this.newSupplier.location.trim() ||
      !this.newSupplier.telephone.trim()
    ) {
      alert('Please fill in all required fields.');
      return;
    }

    const supplier: Supplier = {
      id: Date.now(),
      name: this.newSupplier.name.trim(),
      location: this.newSupplier.location.trim(),
      telephone: this.newSupplier.telephone.trim(),
      email: this.newSupplier.email.trim(),
      address: this.newSupplier.address.trim(),
      products: Number(this.newSupplier.products) || 0,
      status: 'Active'
    };

    this.suppliers = [supplier, ...this.suppliers];
    this.closeAddModal();
  }

  viewSupplier(supplier: Supplier): void {
    this.selectedSupplier = supplier;
    this.showViewModal = true;
  }

  closeViewModal(): void {
    this.showViewModal = false;
    this.selectedSupplier = null;
  }

  toggleStatus(supplier: Supplier): void {
    supplier.status =
      supplier.status === 'Active' ? 'Inactive' : 'Active';
  }
}
