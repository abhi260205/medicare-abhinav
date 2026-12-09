import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-pharmacy',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-head">
      <div>
        <h2>Pharmacy &amp; Medicine Stock</h2>
        <p class="muted">{{ isStaff ? 'Manage medicine inventory & fulfil patient orders' : 'Order prescribed or OTC medicines' }}</p>
      </div>
      <div style="display:flex; gap:0.5rem;">
        <button class="btn btn-outline" [class.btn-primary]="tab === 'catalog'" (click)="tab = 'catalog'">Medicines</button>
        <button class="btn btn-outline" [class.btn-primary]="tab === 'orders'" (click)="tab = 'orders'; loadOrders()">
          {{ isStaff ? 'All Orders' : 'My Orders' }}
        </button>
        <button *ngIf="isStaff" class="btn btn-primary" (click)="openAddModal()">+ Add Medicine</button>
      </div>
    </div>

    <!-- Catalog Tab -->
    <ng-container *ngIf="tab === 'catalog'">
      <div class="card" style="margin-bottom: 1rem;">
        <div class="toolbar">
          <input class="form-control" style="max-width:300px;" [(ngModel)]="search" (keyup.enter)="loadMedicines()" placeholder="Search medicine or category...">
          <button class="btn btn-primary btn-sm" (click)="loadMedicines()">Search</button>
          <label style="display:flex; align-items:center; gap:0.4rem; font-size:0.85rem; cursor:pointer;">
            <input type="checkbox" [(ngModel)]="lowStockOnly" (change)="loadMedicines()"> Low Stock Only (&lt; 10)
          </label>
        </div>
      </div>

      <div [class.pharmacy-layout]="role === 'PATIENT'">
        <div class="card">
          <div *ngIf="loadingMeds" class="spinner"></div>
          <div class="table-wrap" *ngIf="!loadingMeds && medicines.length > 0">
            <table>
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Expiry</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let m of medicines">
                  <td><strong>{{ m.name }}</strong><br><span class="muted">{{ m.description }}</span></td>
                  <td>{{ m.category }}</td>
                  <td>₹{{ m.price }}</td>
                  <td>
                    <span class="badge" [ngClass]="{
                      'badge-danger': m.stock === 0,
                      'badge-warning': m.stock > 0 && m.stock < 10,
                      'badge-success': m.stock >= 10
                    }">
                      {{ m.stock === 0 ? 'Out of stock' : (m.stock < 10 ? 'Low stock: ' + m.stock : 'In stock: ' + m.stock) }}
                    </span>
                  </td>
                  <td>
                    {{ m.expiry_date }}
                    <span *ngIf="m.is_expired" class="badge badge-danger" style="margin-left:0.3rem;">Expired</span>
                  </td>
                  <td>
                    <button *ngIf="role === 'PATIENT'"
                            class="btn btn-primary btn-sm"
                            [disabled]="m.stock === 0 || m.is_expired"
                            (click)="addToCart(m)">
                      {{ m.is_expired ? 'Expired' : (m.stock === 0 ? 'Out of Stock' : '+ Add') }}
                    </button>
                    <div *ngIf="isStaff" style="display:flex; gap:0.35rem;">
                      <button class="btn btn-outline btn-sm" (click)="openEditModal(m)">Edit</button>
                      <button class="btn btn-danger btn-sm" (click)="confirmDeleteMed = m">Delete</button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div *ngIf="!loadingMeds && medicines.length === 0" class="empty-state">No medicines found.</div>
        </div>

        <!-- Patient Cart -->
        <div class="card cart-card" *ngIf="role === 'PATIENT'">
          <h3 style="margin-top:0;">Your Cart ({{ cart.length }})</h3>
          <div *ngIf="cart.length === 0" class="empty-state">Cart is empty. Add medicines to order.</div>
          <div *ngFor="let c of cart; let i = index" class="cart-item">
            <div>
              <strong>{{ c.name }}</strong><br>
              <span class="muted">₹{{ c.price }} each</span>
            </div>
            <div style="display:flex; align-items:center; gap:0.4rem;">
              <input class="form-control" type="number" min="1" [(ngModel)]="c.qty" style="width:65px; padding:0.3rem;">
              <button class="btn btn-outline btn-sm" (click)="cart.splice(i, 1)">✕</button>
            </div>
          </div>
          <div *ngIf="cart.length > 0" class="cart-footer">
            <div class="total-row">
              <span>Total:</span>
              <strong>₹{{ cartTotal }}</strong>
            </div>
            <button class="btn btn-primary" style="width:100%;" [disabled]="placingOrder" (click)="checkout()">
              {{ placingOrder ? 'Placing Order...' : 'Checkout & Place Order' }}
            </button>
          </div>
        </div>
      </div>
    </ng-container>

    <!-- Orders Tab -->
    <div class="card" *ngIf="tab === 'orders'">
      <div *ngIf="loadingOrders" class="spinner"></div>
      <div class="table-wrap" *ngIf="!loadingOrders && orders.length > 0">
        <table>
          <thead>
            <tr>
              <th>Order #</th>
              <th>Date</th>
              <th *ngIf="isStaff">Patient</th>
              <th>Items</th>
              <th>Total</th>
              <th>Status</th>
              <th *ngIf="isStaff">Fulfil</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let o of orders">
              <td>#{{ o.id }}</td>
              <td>{{ o.created_at | slice:0:10 }}</td>
              <td *ngIf="isStaff">{{ o.patient_name }}</td>
              <td>
                <div *ngFor="let it of o.items">{{ it.medicine_name }} × {{ it.qty }}</div>
              </td>
              <td><strong>₹{{ o.total_amount }}</strong></td>
              <td>
                <span class="badge" [ngClass]="{
                  'badge-warning': o.status === 'PENDING',
                  'badge-success': o.status === 'DELIVERED',
                  'badge-danger': o.status === 'CANCELLED'
                }">{{ o.status }}</span>
              </td>
              <td *ngIf="isStaff">
                <button *ngIf="o.status === 'PENDING'" class="btn btn-primary btn-sm" (click)="setOrderStatus(o.id, 'DELIVERED')">Mark Delivered</button>
                <button *ngIf="o.status === 'PENDING'" class="btn btn-outline btn-sm" (click)="setOrderStatus(o.id, 'CANCELLED')">Cancel</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div *ngIf="!loadingOrders && orders.length === 0" class="empty-state">No orders yet.</div>
    </div>

    <!-- Delete Medicine Confirmation Modal -->
    <div class="modal-backdrop" *ngIf="confirmDeleteMed" (click)="confirmDeleteMed = null">
      <div class="modal-box" style="max-width:420px;" (click)="$event.stopPropagation()">
        <h3 style="margin-top:0;">Remove Medicine</h3>
        <p>Are you sure you want to remove <strong>{{ confirmDeleteMed.name }}</strong> from the pharmacy inventory?</p>
        <div style="display:flex; gap:0.5rem; justify-content:flex-end; margin-top:1.25rem;">
          <button class="btn btn-outline" (click)="confirmDeleteMed = null">Cancel</button>
          <button class="btn btn-danger" (click)="deleteMed(confirmDeleteMed.id)">Remove</button>
        </div>
      </div>
    </div>

    <!-- Add/Edit Medicine Modal -->
    <div class="modal-backdrop" *ngIf="medModalOpen" (click)="medModalOpen = false">
      <div class="modal-box" (click)="$event.stopPropagation()">
        <h3 style="margin-top:0;">{{ editingMedId ? 'Edit Medicine' : 'Add Medicine' }}</h3>
        <div class="form-group"><label>Name *</label><input class="form-control" [(ngModel)]="medForm.name"></div>
        <div class="form-group"><label>Category *</label><input class="form-control" [(ngModel)]="medForm.category"></div>
        <div class="form-group"><label>Description</label><input class="form-control" [(ngModel)]="medForm.description"></div>
        <div class="grid-2">
          <div class="form-group"><label>Price (₹) *</label><input class="form-control" type="number" min="0" [(ngModel)]="medForm.price"></div>
          <div class="form-group"><label>Stock *</label><input class="form-control" type="number" min="0" [(ngModel)]="medForm.stock"></div>
        </div>
        <div class="form-group"><label>Expiry Date *</label><input class="form-control" type="date" [(ngModel)]="medForm.expiry_date"></div>
        <div style="display:flex; gap:0.5rem; justify-content:flex-end;">
          <button class="btn btn-outline" (click)="medModalOpen = false">Cancel</button>
          <button class="btn btn-primary" (click)="saveMed()">Save Medicine</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; gap: 1rem; }
    .page-head h2 { margin: 0; }
    .muted { color: var(--text-muted); font-size: 0.8rem; margin: 0; }
    .toolbar { display: flex; gap: 0.75rem; align-items: center; flex-wrap: wrap; }
    .pharmacy-layout { display: grid; grid-template-columns: 2fr 1fr; gap: 1rem; align-items: start; }
    @media (max-width: 900px) { .pharmacy-layout { grid-template-columns: 1fr; } }
    .cart-item { display: flex; justify-content: space-between; align-items: center; padding: 0.6rem 0; border-bottom: 1px solid var(--border); }
    .cart-footer { margin-top: 1rem; }
    .total-row { display: flex; justify-content: space-between; font-size: 1.05rem; margin-bottom: 0.75rem; }
  `]
})
export class PharmacyComponent implements OnInit {
  role = '';
  isStaff = false;
  tab: 'catalog' | 'orders' = 'catalog';

  loadingMeds = true;
  medicines: any[] = [];
  search = '';
  lowStockOnly = false;

  cart: any[] = [];
  prescriptionId: number | null = null;
  placingOrder = false;

  loadingOrders = false;
  orders: any[] = [];

  medModalOpen = false;
  editingMedId: number | null = null;
  medForm: any = { name: '', category: '', description: '', price: 0, stock: 0, expiry_date: '' };
  confirmDeleteMed: any = null;

  constructor(private api: ApiService, private auth: AuthService, private toast: ToastService) {}

  ngOnInit() {
    this.role = this.auth.currentUser?.role || '';
    this.isStaff = this.role === 'PHARMACIST' || this.role === 'ADMIN';

    const savedCart = sessionStorage.getItem('medicare_cart');
    if (savedCart) {
      try {
        const parsed = JSON.parse(savedCart);
        this.cart = parsed.items || [];
        this.prescriptionId = parsed.prescription_id || null;
        sessionStorage.removeItem('medicare_cart');
      } catch {}
    }

    this.loadMedicines();
  }

  get cartTotal(): number {
    return this.cart.reduce((sum, c) => sum + Number(c.price) * Number(c.qty || 1), 0);
  }

  loadMedicines() {
    this.loadingMeds = true;
    this.api.getMedicines({ search: this.search, lowStock: this.lowStockOnly ? 'true' : '', limit: 50 }).subscribe({
      next: res => { this.medicines = res.data; this.loadingMeds = false; },
      error: () => { this.loadingMeds = false; this.toast.error('Failed to load medicines'); }
    });
  }

  addToCart(m: any) {
    const existing = this.cart.find(c => c.medicine_id === m.id);
    if (existing) existing.qty += 1;
    else this.cart.push({ medicine_id: m.id, name: m.name, price: Number(m.price), qty: 1 });
    this.toast.success(`${m.name} added to cart`);
  }

  checkout() {
    if (this.cart.length === 0) return;
    this.placingOrder = true;
    this.api.createOrder({
      prescription_id: this.prescriptionId,
      items: this.cart.map(c => ({ medicine_id: c.medicine_id, qty: Number(c.qty) }))
    }).subscribe({
      next: () => {
        this.placingOrder = false;
        this.cart = [];
        this.prescriptionId = null;
        this.toast.success('Order placed! Stock updated.');
        this.loadMedicines();
        this.tab = 'orders';
        this.loadOrders();
      },
      error: err => {
        this.placingOrder = false;
        this.toast.error(err.error?.message || 'Order failed');
      }
    });
  }

  loadOrders() {
    this.loadingOrders = true;
    this.api.getOrders({ limit: 30 }).subscribe({
      next: res => { this.orders = res.data; this.loadingOrders = false; },
      error: () => { this.loadingOrders = false; this.toast.error('Failed to load orders'); }
    });
  }

  setOrderStatus(id: number, status: string) {
    this.api.updateOrderStatus(id, status).subscribe({
      next: () => { this.toast.success(`Order marked ${status}`); this.loadOrders(); this.loadMedicines(); },
      error: err => this.toast.error(err.error?.message || 'Failed to update order')
    });
  }

  openAddModal() {
    this.editingMedId = null;
    this.medForm = { name: '', category: '', description: '', price: 50, stock: 20, expiry_date: '2027-12-31' };
    this.medModalOpen = true;
  }

  openEditModal(m: any) {
    this.editingMedId = m.id;
    this.medForm = { ...m };
    this.medModalOpen = true;
  }

  saveMed() {
    const req$ = this.editingMedId
      ? this.api.updateMedicine(this.editingMedId, this.medForm)
      : this.api.createMedicine(this.medForm);

    req$.subscribe({
      next: () => {
        this.toast.success('Medicine saved');
        this.medModalOpen = false;
        this.loadMedicines();
      },
      error: err => this.toast.error(err.error?.message || 'Save failed')
    });
  }

  deleteMed(id: number) {
    this.api.deleteMedicine(id).subscribe({
      next: () => {
        this.toast.success('Medicine removed');
        this.confirmDeleteMed = null;
        this.loadMedicines();
      },
      error: () => this.toast.error('Delete failed')
    });
  }
}
