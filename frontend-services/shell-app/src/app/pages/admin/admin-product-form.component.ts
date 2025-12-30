import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductService } from '../../services/product.service';

@Component({
  selector: 'app-admin-product-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './admin-product-form.component.html',
  styleUrls: ['./admin-product-form.component.scss']
})
export class AdminProductFormComponent implements OnInit {
  productForm: FormGroup;
  
  categories = ['Vegetables', 'Fruits', 'Dairy', 'Bakery', 'Beverages', 'Snacks', 'Spices', 'Oils'];
  units = ['kg', 'liter', 'piece', 'dozen', 'pack', 'box'];
  isLoading = false;
  isEditMode = false;
  productId: number | null = null;
  message = '';
  messageType = '';

  constructor(
    private fb: FormBuilder,
    private productService: ProductService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.productForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      description: ['', [Validators.required, Validators.minLength(10)]],
      price: [0, [Validators.required, Validators.min(0.01)]],
      category: ['', [Validators.required]],
      stockQuantity: [0, [Validators.required, Validators.min(1)]],
      image: ['', [Validators.required]],
      unit: ['', [Validators.required]]
    });
  }

  ngOnInit() {
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.isEditMode = true;
        this.productId = params['id'];
        this.loadProduct();
      }
    });
  }

  loadProduct() {
    if (!this.productId) return;
    this.productService.getProductById(this.productId).subscribe({
      next: (product) => {
        this.productForm.patchValue(product);
      },
      error: (error) => {
        this.showMessage('Error loading product', 'danger');
      }
    });
  }

  saveProduct() {
    if (this.productForm.valid) {
      this.isLoading = true;
      const formValue = this.productForm.value;

      if (this.isEditMode && this.productId) {
        this.productService.updateProduct(this.productId, formValue).subscribe({
          next: (response) => {
            this.showMessage('Product updated successfully', 'success');
            setTimeout(() => this.router.navigate(['/admin']), 1500);
          },
          error: (error) => {
            this.showMessage('Error updating product', 'danger');
            this.isLoading = false;
          }
        });
      } else {
        this.productService.createProduct(formValue).subscribe({
          next: (response) => {
            this.showMessage('Product created successfully', 'success');
            setTimeout(() => this.router.navigate(['/admin']), 1500);
          },
          error: (error) => {
            this.showMessage('Error creating product', 'danger');
            this.isLoading = false;
          }
        });
      }
    } else {
      this.markFormGroupTouched();
      this.showMessage('Please fill all required fields correctly', 'warning');
    }
  }

  markFormGroupTouched() {
    Object.keys(this.productForm.controls).forEach(key => {
      this.productForm.get(key)?.markAsTouched();
    });
  }

  get name() { return this.productForm.get('name'); }
  get description() { return this.productForm.get('description'); }
  get price() { return this.productForm.get('price'); }
  get category() { return this.productForm.get('category'); }
  get stockQuantity() { return this.productForm.get('stockQuantity'); }
  get image() { return this.productForm.get('image'); }
  get unit() { return this.productForm.get('unit'); }

  showMessage(msg: string, type: string) {
    this.message = msg;
    this.messageType = type;
    setTimeout(() => this.message = '', 3000);
  }

  cancel() {
    this.router.navigate(['/admin']);
  }
}
