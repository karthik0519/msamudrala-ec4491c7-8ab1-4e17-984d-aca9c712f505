import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ApiService } from '../../../core/services/api.service';
import { StateService } from '../../../core/services/state.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent {
  loginForm: FormGroup;
  errorMessage: string | null = null;
  loading = false;
  private returnUrl: string;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private apiService: ApiService,
    private stateService: StateService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });

    // Get return url from route parameters or default to '/'
    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/dashboard';
  }

  get email() {
    return this.loginForm.get('email');
  }

  get password() {
    return this.loginForm.get('password');
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      return;
    }

    this.loading = true;
    this.errorMessage = null;
    this.stateService.setLoading(true);

    const { email, password } = this.loginForm.value;

    this.apiService.post<any>('/auth/login', { email, password }).subscribe({
      next: (response) => {
        // Store token and user data
        this.authService.setToken(response.access_token);
        this.authService.setUser(response.user);

        // Navigate to return url or dashboard
        this.router.navigate([this.returnUrl]);
        this.loading = false;
        this.stateService.setLoading(false);
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Invalid email or password';
        this.loading = false;
        this.stateService.setLoading(false);
        this.stateService.setError(this.errorMessage);
      },
    });
  }
}
