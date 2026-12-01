import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  id: number;
  fullName: string;
  username: string;
  email: string;
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl = 'http://localhost:8080/api/auth';

  login(
    credentials: LoginRequest,
    rememberMe: boolean
  ): Observable<LoginResponse> {

    return this.http.post<LoginResponse>(
      `${this.apiUrl}/login`,
      credentials
    ).pipe(
      tap(response => {
        this.storeAccessToken(
          response.accessToken,
          rememberMe
        );
      })
    );
  }

  private storeAccessToken(
    token: string,
    rememberMe: boolean
  ): void {

    if (typeof window === 'undefined') {
      return;
    }

    localStorage.removeItem('pva_access_token');
    sessionStorage.removeItem('pva_access_token');

    if (rememberMe) {
      localStorage.setItem('pva_access_token', token);
    } else {
      sessionStorage.setItem('pva_access_token', token);
    }
  }

  getAccessToken(): string | null {

    if (typeof window === 'undefined') {
      return null;
    }

    return sessionStorage.getItem('pva_access_token')
      ?? localStorage.getItem('pva_access_token');
  }

  logout(): void {

    if (typeof window === 'undefined') {
      return;
    }

    localStorage.removeItem('pva_access_token');
    sessionStorage.removeItem('pva_access_token');
  }
}