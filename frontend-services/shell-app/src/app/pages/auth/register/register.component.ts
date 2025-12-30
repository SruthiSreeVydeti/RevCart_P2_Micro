import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent {
  registerForm: FormGroup;
  showPassword = false;
  showConfirmPassword = false;
  isLoading = false;
  
  // OTP verification
  showOtpVerification = false;
  otp = '';
  otpLoading = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.registerForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
      agreeTerms: [false, [Validators.requiredTrue]]
    }, { validators: this.passwordMatchValidator });
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  passwordMatchValidator(control: AbstractControl): {[key: string]: any} | null {
    const password = control.get('password');
    const confirmPassword = control.get('confirmPassword');
    
    if (password && confirmPassword && password.value !== confirmPassword.value) {
      return { 'passwordMismatch': true };
    }
    return null;
  }

  onRegister() {
    if (this.registerForm.valid) {
      this.isLoading = true;
      const formValue = this.registerForm.value;
      
      const userData = {
        firstName: formValue.firstName.trim(),
        lastName: formValue.lastName.trim(),
        email: formValue.email.trim(),
        password: formValue.password,
        phone: formValue.phone.trim()
      };
      
      this.authService.register(userData).subscribe({
        next: (response) => {
          this.showOtpVerification = true;
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Registration error:', error);
          alert(error.error?.message || 'Registration failed. Please try again.');
          this.isLoading = false;
        }
      });
    } else {
      this.markFormGroupTouched();
    }
  }

  markFormGroupTouched() {
    Object.keys(this.registerForm.controls).forEach(key => {
      this.registerForm.get(key)?.markAsTouched();
    });
  }

  verifyOtp() {
    if (!this.otp || this.otp.length !== 6) {
      alert('Please enter a valid 6-digit OTP');
      return;
    }

    this.otpLoading = true;
    this.authService.verifyOtp(this.registerForm.value.email, this.otp).subscribe({
      next: (response) => {
        alert('Email verified successfully! You can now login.');
        this.router.navigate(['/login']);
        this.otpLoading = false;
      },
      error: (error) => {
        console.error('OTP verification error:', error);
        alert(error.error?.message || 'OTP verification failed');
        this.otpLoading = false;
      }
    });
  }

  resendOtp() {
    this.authService.sendOtp(this.registerForm.value.email).subscribe({
      next: (response) => {
        alert('OTP sent to your email');
      },
      error: (error) => {
        console.error('Resend OTP error:', error);
        alert('Failed to resend OTP: ' + (error.error?.message || error.message));
      }
    });
  }

  get firstName() { return this.registerForm.get('firstName'); }
  get lastName() { return this.registerForm.get('lastName'); }
  get email() { return this.registerForm.get('email'); }
  get phone() { return this.registerForm.get('phone'); }
  get password() { return this.registerForm.get('password'); }
  get confirmPassword() { return this.registerForm.get('confirmPassword'); }
  get agreeTerms() { return this.registerForm.get('agreeTerms'); }
}
