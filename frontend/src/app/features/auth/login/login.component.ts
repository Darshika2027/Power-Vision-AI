import { Component, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

import { AuthService } from '../services/auth.service';
import { ToolSceneComponent } from './tool-scene/tool-scene.component';

const emailOrUsernameValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const value = String(control.value ?? '').trim();

  if (!value) {
    return null;
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const usernamePattern = /^[a-zA-Z0-9._-]{3,50}$/;

  return emailPattern.test(value) || usernamePattern.test(value)
    ? null
    : { emailOrUsername: true };
};

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ToolSceneComponent
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);

  readonly loginForm = this.formBuilder.group({
    username: [
      '',
      [
        Validators.required,
        emailOrUsernameValidator
      ]
    ],
    password: [
      '',
      Validators.required
    ],
    rememberMe: [true]
  });

  showPassword = false;
  isLoading = false;

  statusMessage = '';
  statusType: 'success' | 'error' | '' = '';

  get usernameControl(): AbstractControl {
    return this.loginForm.controls.username;
  }

  get passwordControl(): AbstractControl {
    return this.loginForm.controls.password;
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(): void {
    this.statusMessage = '';
    this.statusType = '';

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    if (this.isLoading) {
      return;
    }

    const credentials = {
      username: this.usernameControl.value.trim(),
      password: this.passwordControl.value
    };

    const rememberMe = Boolean(
      this.loginForm.controls.rememberMe.value
    );

    this.isLoading = true;

    this.authService.login(credentials, rememberMe)
      .pipe(
        finalize(() => {
          this.isLoading = false;
        })
      )
      .subscribe({
        next: response => {
          this.statusType = 'success';
          this.statusMessage =
            `Welcome, ${response.fullName}. Authentication successful.`;
        },
        error: (error: HttpErrorResponse) => {
          this.statusType = 'error';

          if (error.status === 401 || error.status === 403) {
            this.statusMessage =
              'Invalid username or password.';
          } else if (error.status === 0) {
            this.statusMessage =
              'Unable to connect to the authentication server.';
          } else {
            this.statusMessage =
              error.error?.message ||
              'Login failed. Please try again.';
          }
        }
      });
  }

  onForgotPassword(event: Event): void {
    event.preventDefault();
  }
}
