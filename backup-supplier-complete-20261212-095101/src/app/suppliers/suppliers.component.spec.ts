import { TestBed } from '@angular/core/testing';
import { SuppliersComponent } from './suppliers.component';

describe('SuppliersComponent', () => {
  let fixture: any;
  let component: SuppliersComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SuppliersComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(SuppliersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the supplier component', () => {
    expect(component).toBeTruthy();
  });

  it('should initially contain five sample suppliers', () => {
    expect(component.suppliers.length).toBe(5);
  });

  it('should calculate active supplier count correctly', () => {
    expect(component.activeCount).toBe(4);
  });

  it('should calculate inactive supplier count correctly', () => {
    expect(component.inactiveCount).toBe(1);
  });

  it('should search suppliers by name', () => {
    component.searchTerm = 'ABC Electrical';
    expect(component.filteredSuppliers.length).toBe(1);
    expect(component.filteredSuppliers[0].name).toBe('ABC Electrical Distributors');
  });

  it('should search suppliers by location', () => {
    component.searchTerm = 'Galle';
    expect(component.filteredSuppliers.length).toBe(1);
    expect(component.filteredSuppliers[0].location).toBe('Galle');
  });

  it('should filter active suppliers', () => {
    component.selectedStatus = 'Active';
    expect(component.filteredSuppliers.length).toBe(4);
  });

  it('should filter inactive suppliers', () => {
    component.selectedStatus = 'Inactive';
    expect(component.filteredSuppliers.length).toBe(1);
  });

  it('should open the add supplier modal', () => {
    component.openAddModal();
    expect(component.showAddModal).toBe(true);
  });

  it('should close the add supplier modal', () => {
    component.openAddModal();
    component.closeAddModal();
    expect(component.showAddModal).toBe(false);
  });

  it('should add a valid supplier', () => {
    component.newSupplier = {
      name: 'Test Supplier',
      location: 'Colombo',
      telephone: '0771234567',
      email: 'test@example.com',
      address: 'Colombo',
      products: 10
    };

    component.addSupplier();

    expect(component.suppliers.length).toBe(6);
    expect(component.suppliers[0].name).toBe('Test Supplier');
    expect(component.showAddModal).toBe(false);
  });

  it('should not add a supplier with missing required fields', () => {
    const initialCount = component.suppliers.length;
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    component.newSupplier.name = '';
    component.newSupplier.location = 'Colombo';
    component.newSupplier.telephone = '0771234567';

    component.addSupplier();

    expect(component.suppliers.length).toBe(initialCount);
    expect(alertSpy).toHaveBeenCalled();

    alertSpy.mockRestore();
  });

  it('should open supplier details', () => {
    const supplier = component.suppliers[0];

    component.viewSupplier(supplier);

    expect(component.showViewModal).toBe(true);
    expect(component.selectedSupplier).toBe(supplier);
  });

  it('should close supplier details', () => {
    component.viewSupplier(component.suppliers[0]);
    component.closeViewModal();

    expect(component.showViewModal).toBe(false);
    expect(component.selectedSupplier).toBeNull();
  });

  it('should toggle supplier status', () => {
    const supplier = component.suppliers[0];

    expect(supplier.status).toBe('Active');

    component.toggleStatus(supplier);

    expect(supplier.status).toBe('Inactive');

    component.toggleStatus(supplier);

    expect(supplier.status).toBe('Active');
  });
});
