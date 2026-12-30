import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { AuthService } from '../features/auth/services/auth.service';

export interface Product {
  id: number;
  name: string;
  sku: string;
  barcode: string | null;
  category: string;
  cost: number;
  selling: number;
  stock: number;
  active: boolean;
  icon: string;
  createdAt?: string;
  updatedAt?: string;
}

export type ProductRequest = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>;

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly apiUrl = 'http://localhost:8080/api/products';

  private headers(): HttpHeaders | null {
    const token = this.auth.getAccessToken();
    return token ? new HttpHeaders({
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    }) : null;
  }

  private authError<T>(): Observable<T> {
    return throwError(() => new Error('Please log in before accessing products.'));
  }

  getAll(search?: string): Observable<Product[]> {
    const headers = this.headers();
    if (!headers) return this.authError<Product[]>();
    let params = new HttpParams();
    if (search?.trim()) params = params.set('search', search.trim());
    return this.http.get<Product[]>(this.apiUrl, { headers, params });
  }

  lookup(code: string): Observable<Product> {
    const headers = this.headers();
    if (!headers) return this.authError<Product>();
    return this.http.get<Product>(`${this.apiUrl}/lookup`, {
      headers, params: new HttpParams().set('code', code.trim())
    });
  }

  getById(id: number): Observable<Product> {
    const headers = this.headers();
    return headers ? this.http.get<Product>(`${this.apiUrl}/${id}`, { headers })
      : this.authError<Product>();
  }

  create(request: ProductRequest): Observable<Product> {
    const headers = this.headers();
    return headers ? this.http.post<Product>(this.apiUrl, request, { headers })
      : this.authError<Product>();
  }

  update(id: number, request: ProductRequest): Observable<Product> {
    const headers = this.headers();
    return headers ? this.http.put<Product>(`${this.apiUrl}/${id}`, request, { headers })
      : this.authError<Product>();
  }

  delete(id: number): Observable<void> {
    const headers = this.headers();
    return headers ? this.http.delete<void>(`${this.apiUrl}/${id}`, { headers })
      : this.authError<void>();
  }
}
