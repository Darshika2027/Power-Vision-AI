import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {

  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);

  readonly isLoading = signal(false);
  readonly showPassword = signal(false);
  readonly statusMessage = signal<string | null>(null);
  readonly statusType = signal<'success' | 'error' | null>(null);

  readonly loginForm = this.fb.nonNullable.group({
    username: ['', Validators.required],
    password: ['', [
      Validators.required,
      Validators.minLength(6)
    ]],
    rememberMe: [true]
  });

  togglePasswordVisibility(): void {
    this.showPassword.update(value => !value);
  }

  onSubmit(): void {

    this.statusMessage.set(null);
    this.statusType.set(null);

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    if (this.isLoading()) {
      return;
    }

    const formValue = this.loginForm.getRawValue();

    this.isLoading.set(true);

    this.authService.login(
      {
        username: formValue.username.trim(),
        password: formValue.password
      },
      formValue.rememberMe
    ).pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({

      next: response => {
        this.statusType.set('success');
        this.statusMessage.set(
          `Welcome, ${response.fullName}. Authentication successful.`
        );
      },

      error: (error: HttpErrorResponse) => {
        this.statusType.set('error');
        this.statusMessage.set(
          this.getErrorMessage(error)
        );
      }
    });
  }

  private getErrorMessage(error: HttpErrorResponse): string {

    if (error.status === 0) {
      return 'Unable to connect to the server. Please check that the backend is running.';
    }

    if (error.status === 401) {
      return 'Invalid username/email or password. Please try again.';
    }

    if (error.status === 400) {
      return 'Please check your login details and try again.';
    }

    if (error.status >= 500) {
      return 'A server error occurred. Please try again later.';
    }

    return 'Login failed. Please try again.';
  }
}
