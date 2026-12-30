import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { AuthService } from '../features/auth/services/auth.service';

export interface Product {
  id: number;
  name: string;
  sku: string;
  barcode: string | null;
  rackLocation: string | null;
  supplierId: number | null;
  supplierName: string | null;
  category: string;
  cost: number;
  selling: number;
  stock: number;
  active: boolean;
  icon: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductRequest {
  name: string;
  sku: string;
  barcode?: string | null;
  rackLocation?: string | null;
  supplierId?: number | null;
  category: string;
  cost: number;
  selling: number;
  stock: number;
  active: boolean;
  icon: string;
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiUrl = 'http://localhost:8080/api/products';

  private getHeaders(): HttpHeaders | null {
    const token = this.authService.getAccessToken();
    if (!token) return null;

    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    });
  }

  private authenticationError<T>(): Observable<T> {
    return throwError(() => new Error('Please log in before accessing products.'));
  }

  getAll(search?: string, category?: string, active?: boolean): Observable<Product[]> {
    const headers = this.getHeaders();
    if (!headers) return this.authenticationError<Product[]>();

    let params = new HttpParams();
    if (search?.trim()) params = params.set('search', search.trim());
    if (category?.trim()) params = params.set('category', category.trim());
    if (active !== undefined) params = params.set('active', String(active));

    return this.http.get<Product[]>(this.apiUrl, { headers, params });
  }

  getBySupplier(supplierId: number): Observable<Product[]> {
    const headers = this.getHeaders();
    if (!headers) return this.authenticationError<Product[]>();

    return this.http.get<Product[]>(
      `${this.apiUrl}/by-supplier/${supplierId}`,
      { headers }
    );
  }

  getByBarcode(barcode: string): Observable<Product[]> {
    const headers = this.getHeaders();
    if (!headers) return this.authenticationError<Product[]>();

    return this.http.get<Product[]>(
      `${this.apiUrl}/by-barcode/${encodeURIComponent(barcode.trim())}`,
      { headers }
    );
  }

  getById(id: number): Observable<Product> {
    const headers = this.getHeaders();
    if (!headers) return this.authenticationError<Product>();
    return this.http.get<Product>(`${this.apiUrl}/${id}`, { headers });
  }

  create(request: ProductRequest): Observable<Product> {
    const headers = this.getHeaders();
    if (!headers) return this.authenticationError<Product>();
    return this.http.post<Product>(this.apiUrl, request, { headers });
  }

  update(id: number, request: ProductRequest): Observable<Product> {
    const headers = this.getHeaders();
    if (!headers) return this.authenticationError<Product>();
    return this.http.put<Product>(`${this.apiUrl}/${id}`, request, { headers });
  }

  delete(id: number): Observable<void> {
    const headers = this.getHeaders();
    if (!headers) return this.authenticationError<void>();
    return this.http.delete<void>(`${this.apiUrl}/${id}`, { headers });
  }
}