import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { SuppliersComponent } from './suppliers.component';
import { Supplier, SupplierService } from './supplier.service';

const sampleSupplier: Supplier = {
  id: 1,
  name: 'ABC Electrical',
  location: 'Colombo',
  telephone: '0771234567',
  email: 'abc@example.com',
  address: 'Colombo',
  products: 12,
  status: 'Active'
};

describe('SuppliersComponent', () => {
  let service: {
    getAll: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    changeStatus: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    service = {
      getAll: vi.fn().mockReturnValue(of([sampleSupplier])),
      create: vi.fn().mockReturnValue(of(sampleSupplier)),
      update: vi.fn().mockReturnValue(of(sampleSupplier)),
      changeStatus: vi.fn().mockReturnValue(of({ ...sampleSupplier, status: 'Inactive' })),
      delete: vi.fn().mockReturnValue(of(void 0))
    };

    await TestBed.configureTestingModule({
      imports: [SuppliersComponent],
      providers: [{ provide: SupplierService, useValue: service }]
    }).compileComponents();
  });

  it('loads suppliers from the API', () => {
    const fixture = TestBed.createComponent(SuppliersComponent);
    fixture.detectChanges();
    expect(service.getAll).toHaveBeenCalled();
    expect(fixture.componentInstance.suppliers).toEqual([sampleSupplier]);
  });

  it('calculates active and inactive supplier counts', () => {
    const fixture = TestBed.createComponent(SuppliersComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.activeCount).toBe(1);
    expect(fixture.componentInstance.inactiveCount).toBe(0);
  });

  it('filters suppliers by name and location', () => {
    const fixture = TestBed.createComponent(SuppliersComponent);
    fixture.detectChanges();
    fixture.componentInstance.searchTerm = 'colombo';
    expect(fixture.componentInstance.filteredSuppliers.length).toBe(1);
    fixture.componentInstance.searchTerm = 'not-found';
    expect(fixture.componentInstance.filteredSuppliers.length).toBe(0);
  });

  it('opens add supplier form with empty values', () => {
    const fixture = TestBed.createComponent(SuppliersComponent);
    fixture.detectChanges();
    fixture.componentInstance.openAddModal();
    expect(fixture.componentInstance.showFormModal).toBe(true);
    expect(fixture.componentInstance.newSupplier.name).toBe('');
  });

  it('validates required fields before submitting', () => {
    const fixture = TestBed.createComponent(SuppliersComponent);
    fixture.detectChanges();
    fixture.componentInstance.openAddModal();
    fixture.componentInstance.saveSupplier();
    expect(service.create).not.toHaveBeenCalled();
    expect(fixture.componentInstance.errorMessage).toContain('required');
  });

  it('calls the API when changing supplier status', () => {
    const fixture = TestBed.createComponent(SuppliersComponent);
    fixture.detectChanges();
    fixture.componentInstance.toggleStatus(sampleSupplier);
    expect(service.changeStatus).toHaveBeenCalledWith(1, 'Inactive');
  });

  it('calls the API when deleting a confirmed supplier', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const fixture = TestBed.createComponent(SuppliersComponent);
    fixture.detectChanges();
    fixture.componentInstance.deleteSupplier(sampleSupplier);
    expect(service.delete).toHaveBeenCalledWith(1);
    vi.restoreAllMocks();
  });

  it('shows an error when the API cannot load suppliers', () => {
    service.getAll.mockReturnValue(throwError(() => new Error('Network unavailable')));
    const fixture = TestBed.createComponent(SuppliersComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.errorMessage).toContain('Network unavailable');
  });
});
