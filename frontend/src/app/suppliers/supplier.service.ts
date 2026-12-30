import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { AuthService } from '../features/auth/services/auth.service';

export type SupplierStatus = 'Active' | 'Inactive';

export interface Supplier {
  id: number;
  name: string;
  location: string;
  telephone: string;
  email: string | null;
  address: string | null;
  products: number;
  status: SupplierStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface SupplierRequest {
  name: string;
  location: string;
  telephone: string;
  email: string;
  address: string;
  products: number;
  status?: SupplierStatus;
}

@Injectable({ providedIn: 'root' })
export class SupplierService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiUrl = 'http://localhost:8080/api/suppliers';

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
    return throwError(() => new Error('Please log in before managing suppliers.'));
  }

  getAll(search?: string, status?: SupplierStatus): Observable<Supplier[]> {
    const headers = this.getHeaders();
    if (!headers) return this.authenticationError<Supplier[]>();

    let params = new HttpParams();
    if (search?.trim()) params = params.set('search', search.trim());
    if (status) params = params.set('status', status);

    return this.http.get<Supplier[]>(this.apiUrl, { headers, params });
  }

  getById(id: number): Observable<Supplier> {
    const headers = this.getHeaders();
    if (!headers) return this.authenticationError<Supplier>();
    return this.http.get<Supplier>(`${this.apiUrl}/${id}`, { headers });
  }

  create(request: SupplierRequest): Observable<Supplier> {
    const headers = this.getHeaders();
    if (!headers) return this.authenticationError<Supplier>();
    return this.http.post<Supplier>(this.apiUrl, request, { headers });
  }

  update(id: number, request: SupplierRequest): Observable<Supplier> {
    const headers = this.getHeaders();
    if (!headers) return this.authenticationError<Supplier>();
    return this.http.put<Supplier>(`${this.apiUrl}/${id}`, request, { headers });
  }

  changeStatus(id: number, status: SupplierStatus): Observable<Supplier> {
    const headers = this.getHeaders();
    if (!headers) return this.authenticationError<Supplier>();
    return this.http.patch<Supplier>(
      `${this.apiUrl}/${id}/status`,
      { status },
      { headers }
    );
  }

  delete(id: number): Observable<void> {
    const headers = this.getHeaders();
    if (!headers) return this.authenticationError<void>();
    return this.http.delete<void>(`${this.apiUrl}/${id}`, { headers });
  }
}
