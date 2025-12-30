import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { CartService } from '../../services/cart.service';
import { OrderService } from '../../services/order.service';
import { PaymentService } from '../../services/payment.service';
import { CouponService } from '../../services/coupon.service';
import { AddressService, Address } from '../../services/address.service';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.scss']
})
export class CheckoutComponent implements OnInit {
  addressForm: FormGroup;
  paymentForm: FormGroup;
  couponForm: FormGroup;
  
  savedAddresses: Address[] = [];
  selectedAddressId: number | null = null;
  showAddressForm = false;
  
  orderItems: any[] = [];
  subtotal = 0;
  deliveryFee = 30;
  tax = 0;
  total = 0;
  isProcessing = false;
  order: any = null;
  couponDiscount = 0;
  couponApplied = false;
  couponMessage = '';

  constructor(
    private fb: FormBuilder,
    private cartService: CartService,
    private orderService: OrderService,
    private paymentService: PaymentService,
    private couponService: CouponService,
    private addressService: AddressService,
    private router: Router
  ) {
    this.addressForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      line1: ['', [Validators.required, Validators.minLength(5)]],
      line2: [''],
      city: ['', [Validators.required, Validators.minLength(2)]],
      state: ['', [Validators.required, Validators.minLength(2)]],
      pincode: ['', [Validators.required, Validators.pattern(/^[0-9]{6}$/)]],
      saveThisAddress: [false]
    });

    this.paymentForm = this.fb.group({
      paymentMethod: ['', [Validators.required]],
      upiId: [''],
      cardNumber: [''],
      cardholderName: [''],
      expiryDate: [''],
      cvv: ['']
    });

    this.couponForm = this.fb.group({
      couponCode: ['']
    });
  }

  ngOnInit() {
    this.cartService.cartItems$.subscribe(items => {
      this.orderItems = items;
      this.calculateTotals();
    });
    
    this.addressService.addresses$.subscribe(addresses => {
      this.savedAddresses = addresses;
      if (addresses.length > 0 && !this.selectedAddressId) {
        const defaultAddr = this.addressService.getDefaultAddress();
        if (defaultAddr) {
          this.selectAddress(defaultAddr.id!);
        }
      }
    });
  }

  calculateTotals() {
    this.subtotal = this.orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    this.tax = Math.round(this.subtotal * 0.05);
    this.total = this.subtotal + this.deliveryFee + this.tax - this.couponDiscount;
  }

  applyCoupon() {
    const couponCode = this.couponForm.value.couponCode?.trim();
    if (!couponCode) {
      this.couponMessage = 'Please enter a coupon code';
      return;
    }

    this.couponService.validateCoupon(couponCode, this.subtotal).subscribe({
      next: (response) => {
        if (response.valid) {
          this.couponDiscount = response.discount;
          this.couponApplied = true;
          this.couponMessage = `Coupon applied! Discount: ₹${response.discount}`;
          this.calculateTotals();
        } else {
          this.couponMessage = response.message || 'Invalid coupon code';
          this.couponApplied = false;
          this.couponDiscount = 0;
        }
      },
      error: (error) => {
        this.couponMessage = error.error?.message || 'Error validating coupon';
        this.couponApplied = false;
        this.couponDiscount = 0;
      }
    });
  }

  removeCoupon() {
    this.couponForm.reset();
    this.couponDiscount = 0;
    this.couponApplied = false;
    this.couponMessage = '';
    this.calculateTotals();
  }
  
  selectAddress(addressId: number) {
    this.selectedAddressId = addressId;
    const selected = this.savedAddresses.find(addr => addr.id === addressId);
    if (selected) {
      this.addressForm.patchValue(selected);
      this.showAddressForm = false;
    }
  }
  
  useNewAddress() {
    this.selectedAddressId = null;
    this.addressForm.reset();
    this.showAddressForm = true;
  }
  
  saveAddress() {
    const formValue = this.addressForm.value;
    if (formValue.saveThisAddress && this.addressForm.valid) {
      this.addressService.saveAddress(formValue).subscribe({
        next: () => {
          this.addressService.loadAddresses();
        },
        error: (error) => console.error('Error saving address:', error)
      });
    }
  }

  placeOrder() {
    if (!this.paymentForm.value.paymentMethod) {
      alert('Please select a payment method');
      return;
    }

    if (!this.addressForm.valid) {
      alert('Please fill in all required address fields');
      this.markFormGroupTouched(this.addressForm);
      return;
    }

    if (this.paymentForm.value.paymentMethod === 'upi' && !this.paymentForm.value.upiId) {
      alert('Please enter your UPI ID');
      return;
    }

    if (this.orderItems.length === 0) {
      alert('Your cart is empty');
      return;
    }

    this.isProcessing = true;
    this.saveAddress();
    
    const addressValue = this.addressForm.value;
    const fullAddress = `${addressValue.line1}, ${addressValue.line2}, ${addressValue.city}, ${addressValue.state} ${addressValue.pincode}`;
    
    this.orderService.createOrder(fullAddress, addressValue.phone, this.orderItems, this.total, this.paymentForm.value.paymentMethod.toUpperCase()).subscribe({
      next: (response) => {
        this.order = response;
        this.processPayment();
      },
      error: (error) => {
        alert('Error creating order: ' + (error.error?.message || error.message || 'Please try again.'));
        this.isProcessing = false;
      }
    });
  }

  markFormGroupTouched(formGroup: FormGroup) {
    Object.keys(formGroup.controls).forEach(key => {
      formGroup.get(key)?.markAsTouched();
    });
  }

  processPayment() {
    if (!this.order) return;
    
    if (this.paymentForm.value.paymentMethod === 'cod') {
      this.completeOrder(0);
      return;
    }
    
    const addressValue = this.addressForm.value;
    const options = {
      key: 'rzp_test_Rp922yQaqHsoA8',
      amount: this.total * 100,
      currency: 'INR',
      name: 'RevCart',
      description: `Order #${this.order.orderNumber}`,
      handler: (response: any) => {
        this.completeOrder(response.razorpay_payment_id);
      },
      prefill: {
        name: addressValue.fullName,
        contact: addressValue.phone
      },
      theme: {
        color: '#D6A99D'
      },
      modal: {
        ondismiss: () => {
          this.isProcessing = false;
          alert('Payment cancelled');
        }
      }
    };
    
    const rzp = new (window as any).Razorpay(options);
    rzp.open();
  }

  completeOrder(paymentId: number) {
    this.cartService.clearCart();
    alert(`Order placed successfully! Order ID: ${this.order.id}`);
    this.router.navigate(['/orders']);
    this.isProcessing = false;
  }

  get fullName() { return this.addressForm.get('fullName'); }
  get phone() { return this.addressForm.get('phone'); }
  get line1() { return this.addressForm.get('line1'); }
  get city() { return this.addressForm.get('city'); }
  get state() { return this.addressForm.get('state'); }
  get pincode() { return this.addressForm.get('pincode'); }
}
