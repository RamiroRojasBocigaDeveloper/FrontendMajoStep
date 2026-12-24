import { Component, inject, signal, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormControl } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatDividerModule } from '@angular/material/divider';
import { MatSelectModule } from '@angular/material/select';
import { MatDialogModule, MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatTooltipModule } from '@angular/material/tooltip';

import { ProductoService, Producto, TallaProducto } from '../productos/producto';
import { VentaService } from './venta';
import { MetodoPagoService, MetodoPago } from './metodo-pago';
import { AuthService } from '../auth/auth';
import { SesionTrabajoService, SesionTrabajo } from '../sesiones-trabajo/sesion-trabajo';
import { UsuarioService, Usuario } from '../usuarios/usuario';
import { SuccessDialog } from '../shared/success-dialog';
import { ReciboVentaDialog } from './recibo-venta-dialog';
import { ToastService } from '../shared/toast.service';
import { ImagePreviewDialog } from '../shared/image-preview-dialog';
import { ResumenCierreDialog } from '../sesiones-trabajo/sesiones-trabajo';


interface ItemCarrito extends Producto {
  cantidadVenta: number;
  precioUnitario: number;
  editandoPrecio?: boolean;
  tallaId?: number;
  talla?: string;
}

@Component({
  selector: 'app-talla-select-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <h2 mat-dialog-title>Elige la talla</h2>
    <mat-dialog-content>
      <p class="talla-prod">{{ data.producto.nombre }}</p>
      <div class="talla-grid">
        <button mat-stroked-button type="button" class="talla-btn" *ngFor="let t of data.tallas" (click)="elegir(t)">
          <span class="talla-num">{{ t.talla }}</span>
          <span class="talla-stock">Stock: {{ t.stockActual }}</span>
        </button>
      </div>
    </mat-dialog-content>
  `,
  styles: [`
    .talla-prod { font-weight: 700; color: #333; margin: 0 0 12px; }
    .talla-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(90px, 1fr)); gap: 10px; }
    .talla-btn { display: flex; flex-direction: column; padding: 10px 6px; height: auto; border-radius: 12px; }
    .talla-num { font-size: 20px; font-weight: 800; color: var(--primary-pink); }
    .talla-stock { font-size: 11px; color: #777; }
  `]
})
export class TallaSelectDialog {
  data = inject(MAT_DIALOG_DATA) as { producto: Producto; tallas: TallaProducto[] };
  private dialogRef = inject(MatDialogRef<TallaSelectDialog>);

  elegir(talla: TallaProducto) {
    this.dialogRef.close(talla);
  }
}

@Component({
  selector: 'app-venta-historial-dialog',
  standalone: true,
  imports: [CommonModule, MatTableModule, MatButtonModule, MatIconModule, MatDialogModule, MatDatepickerModule, MatNativeDateModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule],
  template: `
    <div class="historial-wrapper">
      <h2 mat-dialog-title>Historial de Ventas</h2>
      
      <div class="filters">
        <mat-form-field appearance="outline">
          <mat-label>Desde</mat-label>
          <input matInput [matDatepicker]="picker1" [formControl]="fechaInicio">
          <mat-datepicker-toggle matSuffix [for]="picker1"></mat-datepicker-toggle>
          <mat-datepicker #picker1 panelClass="pink-datepicker"></mat-datepicker>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Hasta</mat-label>
          <input matInput [matDatepicker]="picker2" [formControl]="fechaFin">
          <mat-datepicker-toggle matSuffix [for]="picker2"></mat-datepicker-toggle>
          <mat-datepicker #picker2 panelClass="pink-datepicker"></mat-datepicker>
        </mat-form-field>

        <button mat-flat-button color="primary" (click)="buscar()" [disabled]="loading">
          <mat-icon>search</mat-icon> Buscar
        </button>
      </div>

      <div class="table-container">
        <table mat-table [dataSource]="ventas()" class="full-width">
          <ng-container matColumnDef="factura">
            <th mat-header-cell *matHeaderCellDef> Factura </th>
            <td mat-cell *matCellDef="let v"> {{v.numeroFactura}} </td>
          </ng-container>

          <ng-container matColumnDef="fecha">
            <th mat-header-cell *matHeaderCellDef> Fecha </th>
            <td mat-cell *matCellDef="let v">
              {{ (v.fechaRegistroManual || v.createdAt) | date:'short' }}
              <small class="fecha-original" *ngIf="v.fechaRegistroManual">Registrada: {{ v.createdAt | date:'short' }}</small>
            </td>
          </ng-container>

          <ng-container matColumnDef="total">
            <th mat-header-cell *matHeaderCellDef> Total </th>
            <td mat-cell *matCellDef="let v"> {{v.total | currency:'COP' : 'symbol' : '1.0-0'}} </td>
          </ng-container>

          <ng-container matColumnDef="acciones">
            <th mat-header-cell *matHeaderCellDef> - </th>
            <td mat-cell *matCellDef="let v">
              <button mat-icon-button color="accent" (click)="seleccionar(v)">
                <mat-icon>edit</mat-icon>
              </button>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="['factura', 'fecha', 'total', 'acciones']"></tr>
          <tr mat-row *matRowDef="let row; columns: ['factura', 'fecha', 'total', 'acciones'];"></tr>
        </table>
        <div *ngIf="ventas().length === 0 && !loading" class="empty">No hay ventas en este rango.</div>
        <div *ngIf="loading" class="empty">Cargando...</div>
      </div>
    </div>
  `,
  styles: [`
    .historial-wrapper { padding: 20px; max-height: 80vh; display: flex; flex-direction: column; }
    .filters { display: flex; gap: 10px; align-items: baseline; margin-bottom: 20px; }
    .table-container { flex: 1; overflow-y: auto; min-height: 300px; }
    .empty { text-align: center; padding: 40px; color: #999; }
    .fecha-original { display: block; font-size: 11px; color: #999; }
    ::ng-deep .mat-mdc-dialog-content { max-height: none !important; }
  `]
})
export class VentaHistorialDialog implements OnInit {
  private ventaService = inject(VentaService);
  private toast = inject(ToastService);
  dialogRef = inject(MatDialogRef<VentaHistorialDialog>);
  
  fechaInicio = new FormControl(new Date());
  fechaFin = new FormControl(new Date());
  ventas = signal<any[]>([]);
  loading = false;

  ngOnInit() {
    this.buscar();
  }

  buscar() {
    if (!this.fechaInicio.value || !this.fechaFin.value) return;
    
    this.loading = true;
    const inicio = new Date(this.fechaInicio.value);
    inicio.setHours(0,0,0,0);
    const fin = new Date(this.fechaFin.value);
    fin.setHours(23,59,59,999);

    this.ventaService.obtenerPorRango(this.fechaLocal(inicio), this.fechaLocal(fin)).subscribe({
      next: (res) => {
        this.ventas.set(res);
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.ventas.set([]);
        this.toast.error('No se pudo cargar el historial: ' + (err.error?.message || 'Error del servidor'), 'Error');
      }
    });
  }

  private fechaLocal(d: Date): string {
    const yr = d.getFullYear();
    const mo = String(d.getMonth() + 1).padStart(2, '0');
    const da = String(d.getDate()).padStart(2, '0');
    return `${yr}-${mo}-${da}`;
  }

  seleccionar(venta: any) {
    this.dialogRef.close(venta);
  }
}

@Component({
  selector: 'app-venta',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatDividerModule,
    MatSelectModule,
    MatDialogModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatTooltipModule
  ],
  template: `
    <div class="pos-page" *ngIf="sesionActiva() || isAdmin(); else cajaCerrada">

      <!-- Barra superior: título, estado de caja y acciones administrativas (lejos de Cobrar) -->
      <div class="pos-topbar">
        <div class="pos-title">
          <mat-icon class="pos-title-icon">point_of_sale</mat-icon>
          <div>
            <h1>Nueva Venta</h1>
            <span class="caja-status" *ngIf="sesionActiva()"><mat-icon>lock_open</mat-icon> Caja abierta</span>
            <span class="caja-status caja-closed" *ngIf="!sesionActiva()"><mat-icon>lock</mat-icon> Modo administrador</span>
          </div>
        </div>
        <div class="pos-actions">
          <button mat-stroked-button color="primary" *ngIf="isAdmin()" (click)="abrirHistorial()">
            <mat-icon>history</mat-icon> Historial / Editar
          </button>
          <button mat-stroked-button class="close-box-btn" *ngIf="sesionActiva()" (click)="cerrarCajaDirecto()">
            <mat-icon>power_settings_new</mat-icon> Cerrar caja
          </button>
        </div>
      </div>

      <div class="venta-grid">
        <!-- Sección Izquierda: Paso 1 (buscar) y Paso 2 (carrito) -->
        <div class="pos-section">

          <!-- PASO 1: Buscar producto -->
          <mat-card class="pink-card step-card">
            <div class="card-head">
              <div class="step-badge">1</div>
              <div class="head-text">
                <h2>Busca el producto</h2>
                <p>Escribe el nombre o la referencia, o escanea el código de barras.</p>
              </div>
            </div>

            <mat-card-content>
              <div class="search-bar">
                <mat-form-field appearance="outline" class="flex-grow">
                  <mat-label>Nombre, referencia o código de barras</mat-label>
                  <input matInput
                         #searchInput
                         [formControl]="searchControl"
                         placeholder="Ej: Sandalia, CHV-001..."
                         (keyup.enter)="agregarPorReferencia()">
                  <mat-icon matSuffix>search</mat-icon>
                  <mat-hint>Escribe al menos 2 letras para ver los productos</mat-hint>
                </mat-form-field>
              </div>

              <div class="cat-chips" *ngIf="hayBusqueda() && categorias().length > 0">
                <button type="button" class="cat-chip" [class.active]="!categoriaSeleccionada()" (click)="seleccionarCategoria(null)">
                  Todas
                </button>
                <button type="button" class="cat-chip"
                        *ngFor="let c of categorias()"
                        [class.active]="categoriaSeleccionada() === c"
                        (click)="seleccionarCategoria(c)">
                  {{ c }}
                </button>
              </div>

              <div class="product-grid" *ngIf="productosFiltrados().length > 0">
                <div class="product-card" *ngFor="let p of productosFiltrados()" [class.sin-stock]="p.stockActual <= 0">
                  <div class="pc-img">
                    <img *ngIf="p.imagenUrl" [src]="p.imagenUrl" [alt]="p.nombre" (click)="abrirImagen(p.imagenUrl)" matTooltip="Ver foto ampliada">
                    <mat-icon *ngIf="!p.imagenUrl">image</mat-icon>
                  </div>
                  <div class="pc-name">{{ p.nombre }}</div>
                  <div class="pc-ref">{{ p.referencia }}</div>
                  <div class="pc-bottom">
                    <span class="pc-price">{{ p.precioVenta | currency:'COP' : 'symbol' : '1.0-0' }}</span>
                    <span class="stock-badge"
                          [class.badge-ok]="p.stockActual > 5"
                          [class.badge-low]="p.stockActual > 0 && p.stockActual <= 5"
                          [class.badge-empty]="p.stockActual <= 0">
                      {{ p.stockActual <= 0 ? 'Sin stock' : 'Stock: ' + p.stockActual }}
                    </span>
                  </div>
                  <button mat-flat-button class="add-btn" (click)="seleccionarProducto(p)" [disabled]="p.stockActual <= 0">
                    <mat-icon>{{ p.stockActual <= 0 ? 'block' : 'add_shopping_cart' }}</mat-icon>
                    {{ p.stockActual <= 0 ? 'Agotado' : 'Agregar' }}
                  </button>
                </div>
              </div>

              <div class="empty-search" *ngIf="hayBusqueda() && productosFiltrados().length === 0">
                <mat-icon>search_off</mat-icon>
                <p>No encontramos productos con esa búsqueda.</p>
                <small>Prueba con otro nombre o referencia.</small>
              </div>
            </mat-card-content>
          </mat-card>

          <!-- PASO 2: Carrito -->
          <mat-card class="pink-card step-card margin-top">
            <div class="card-head">
              <div class="step-badge">2</div>
              <div class="head-text">
                <h2>Revisa el carrito</h2>
                <p>Ajusta cantidades. El precio solo cambia si tocas el lápiz.</p>
              </div>
            </div>

            <mat-card-content>
              <table mat-table [dataSource]="carrito()" class="full-width">
                <ng-container matColumnDef="producto">
                  <th mat-header-cell *matHeaderCellDef> Producto </th>
                  <td mat-cell *matCellDef="let item">
                    <div class="prod-cell">
                      <img *ngIf="item.imagenUrl" [src]="item.imagenUrl" class="cart-thumb" (click)="abrirImagen(item.imagenUrl)" matTooltip="Ver foto ampliada">
                      <mat-icon *ngIf="!item.imagenUrl" class="cart-thumb-placeholder">image</mat-icon>
                      <span>{{ item.nombre }}<span class="cart-talla" *ngIf="item.talla"> · Talla {{ item.talla }}</span></span>
                    </div>
                  </td>
                </ng-container>

                <ng-container matColumnDef="precio">
                  <th mat-header-cell *matHeaderCellDef> Precio </th>
                  <td mat-cell *matCellDef="let item">
                    <ng-container *ngIf="!item.editandoPrecio; else editandoPrecio">
                      <div class="price-view">
                        <span class="price-text">{{ item.precioUnitario | currency:'COP' : 'symbol' : '1.0-0' }}</span>
                        <button mat-icon-button class="edit-price-btn" matTooltip="Editar precio (regateo)" (click)="editarPrecio(item)">
                          <mat-icon>edit</mat-icon>
                        </button>
                      </div>
                    </ng-container>
                    <ng-template #editandoPrecio>
                      <div class="price-edit">
                        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="price-field">
                          <span matPrefix>$&nbsp;</span>
                          <input matInput type="number" min="0" [(ngModel)]="item.precioUnitario" (keyup.enter)="confirmarPrecio(item)">
                        </mat-form-field>
                        <button mat-icon-button color="primary" matTooltip="Confirmar precio" (click)="confirmarPrecio(item)">
                          <mat-icon>check_circle</mat-icon>
                        </button>
                      </div>
                    </ng-template>
                  </td>
                </ng-container>

                <ng-container matColumnDef="cantidad">
                  <th mat-header-cell *matHeaderCellDef> Cant. </th>
                  <td mat-cell *matCellDef="let item">
                    <div class="qty-control">
                      <button mat-icon-button (click)="modificarCantidad(item, -1)" matTooltip="Quitar uno"><mat-icon>remove_circle_outline</mat-icon></button>
                      <span>{{ item.cantidadVenta }}</span>
                      <button mat-icon-button (click)="modificarCantidad(item, 1)" matTooltip="Agregar uno"><mat-icon>add_circle_outline</mat-icon></button>
                    </div>
                  </td>
                </ng-container>

                <ng-container matColumnDef="subtotal">
                  <th mat-header-cell *matHeaderCellDef> Subtotal </th>
                  <td mat-cell *matCellDef="let item"> {{ (item.precioUnitario * item.cantidadVenta) | currency:'COP' : 'symbol' : '1.0-0' }} </td>
                </ng-container>

                <ng-container matColumnDef="acciones">
                  <th mat-header-cell *matHeaderCellDef> - </th>
                  <td mat-cell *matCellDef="let item">
                    <button mat-icon-button color="warn" matTooltip="Quitar del carrito" (click)="eliminarItem(item)">
                      <mat-icon>delete_forever</mat-icon>
                    </button>
                  </td>
                </ng-container>

                <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
                <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
              </table>

              <div *ngIf="carrito().length === 0" class="empty-cart">
                <mat-icon>shopping_cart_checkout</mat-icon>
                <p>El carrito está vacío</p>
                <small>Busca un producto arriba y tócalo para agregarlo.</small>
              </div>

              <div class="undo-bar" *ngIf="ultimoEliminado() as undo">
                <mat-icon>delete</mat-icon>
                <span>Se quitó "{{ undo.item.nombre }}"</span>
                <button mat-button color="primary" (click)="deshacerEliminar()">Deshacer</button>
                <button mat-icon-button (click)="descartarUndo()" aria-label="Cerrar aviso"><mat-icon>close</mat-icon></button>
              </div>
            </mat-card-content>
          </mat-card>
        </div>

        <!-- Sección Derecha: Paso 3 (cobrar) -->
        <div class="summary-section">
          <mat-card class="total-card">
            <div class="card-head summary-head">
              <div class="step-badge">3</div>
              <div class="head-text">
                <h2>{{ editMode() ? 'Edita la factura' : 'Cobra' }}</h2>
                <p>{{ editMode() ? 'Revisa y guarda los cambios.' : 'Elige cómo paga y confirma.' }}</p>
              </div>
            </div>

            <mat-card-content>
              <div class="total-row">
                <span class="label">{{ editMode() ? 'Factura en edición' : 'Total a Pagar' }}</span>
                <span class="edit-factura" *ngIf="editMode()">{{ facturaEnEdicion() }}</span>
                <span class="value">{{ calcularTotal() | currency:'COP' : 'symbol' : '1.0-0' }}</span>
              </div>
              <mat-divider></mat-divider>
              <div class="items-count">
                <span>{{ carrito().length }} producto(s) en el carrito</span>
              </div>

              <h3 class="payment-title">¿Cómo va a pagar el cliente?</h3>
              <div class="payment-grid">
                <button type="button" class="pay-btn"
                        *ngFor="let mp of metodosPago"
                        [class.selected]="metodoPagoSeleccionado === mp.id"
                        (click)="metodoPagoSeleccionado = mp.id">
                  <mat-icon>{{ iconoPago(mp.nombre) }}</mat-icon>
                  <span>{{ mp.nombre }}</span>
                </button>
              </div>

              <!-- Calculadora de Pago en Efectivo -->
              <div class="cash-section" *ngIf="metodoSeleccionadoEsEfectivo()">
                <h3 class="payment-title">¿Con cuánto paga el cliente?</h3>
                <mat-form-field appearance="outline" class="cash-input">
                  <span matPrefix>$&nbsp;</span>
                  <input matInput type="number" min="0" [(ngModel)]="efectivoRecibido" placeholder="Digite aquí el monto">
                </mat-form-field>

                <div class="quick-amounts-label" *ngIf="montosRapidos().length > 0">O escoja el monto:</div>
                <div class="quick-amounts" *ngIf="montosRapidos().length > 0">
                  <button mat-stroked-button type="button" class="quick-amount-btn"
                          *ngFor="let m of montosRapidos()"
                          [class.selected]="efectivoRecibido === m"
                          (click)="efectivoRecibido = m">
                    {{ m | currency:'COP' : 'symbol' : '1.0-0' }}
                  </button>
                </div>

                <div class="change-box" *ngIf="recibidoNumerico() > 0"
                     [class.insufficient]="cambioADevolver() < 0">
                  <span class="change-label">{{ cambioADevolver() >= 0 ? 'CAMBIO A DEVOLVER' : '¡OJO! FALTA PLATA' }}</span>
                  <span class="change-value">{{ valorCambio() | currency:'COP' : 'symbol' : '1.0-0' }}</span>
                  <span class="change-hint" *ngIf="cambioADevolver() >= 0">Recibido: {{ recibidoNumerico() | currency:'COP' : 'symbol' : '1.0-0' }} — Total: {{ calcularTotal() | currency:'COP' : 'symbol' : '1.0-0' }}</span>
                </div>
              </div>

              <!-- Opciones avanzadas (Solo Administradores) -->
              <button mat-button class="advanced-toggle" *ngIf="isAdmin()" (click)="mostrarAvanzado = !mostrarAvanzado">
                <mat-icon>{{ mostrarAvanzado ? 'expand_less' : 'expand_more' }}</mat-icon>
                Opciones avanzadas (fecha / vendedor)
              </button>

              <div class="advanced-box" *ngIf="isAdmin() && mostrarAvanzado">
                <h3 class="payment-title">Fecha de la venta</h3>
                <mat-form-field appearance="outline" style="width: 100%;">
                  <mat-label>Seleccionar Fecha</mat-label>
                  <input matInput [matDatepicker]="pickerVenta" [formControl]="fechaHistorica">
                  <mat-datepicker-toggle matIconSuffix [for]="pickerVenta"></mat-datepicker-toggle>
                  <mat-datepicker #pickerVenta panelClass="pink-datepicker"></mat-datepicker>
                  <mat-hint>{{ editMode() ? 'Dejar vacío para mantener la fecha actual' : 'Dejar vacío para registrar con fecha actual' }}</mat-hint>
                </mat-form-field>

                <h3 class="payment-title">Asignar a Vendedor</h3>
                <mat-form-field appearance="outline" style="width: 100%;">
                  <mat-label>Seleccionar Vendedor</mat-label>
                  <mat-select [formControl]="vendedorSeleccionado">
                    <mat-option *ngFor="let u of usuarios()" [value]="u.id">
                      <span class="dark-option-text">{{ u.nombre }} ({{ u.rolNombre }})</span>
                    </mat-option>
                  </mat-select>
                  <mat-hint>Si se deja vacío, se asignará a tu sesión actual</mat-hint>
                </mat-form-field>
              </div>

              <button mat-raised-button class="checkout-btn"
                      [disabled]="carrito().length === 0 || loading || !metodoPagoSeleccionado"
                      (click)="finalizarVenta()">
                <mat-icon>{{ editMode() ? 'save' : 'point_of_sale' }}</mat-icon>
                {{ loading ? 'Procesando...' : etiquetaCobrar() }}
              </button>

              <div class="disabled-hint" *ngIf="motivoDeshabilitado()">
                <mat-icon>info</mat-icon> {{ motivoDeshabilitado() }}
              </div>

              <button mat-button class="cancel-edit-btn" *ngIf="editMode()" (click)="cancelarEdicion()">
                <mat-icon>close</mat-icon> Cancelar Edición
              </button>
            </mat-card-content>
          </mat-card>
        </div>
      </div>
    </div>

    <!-- PANTALLA DE BLOQUEO: CAJA CERRADA -->
    <ng-template #cajaCerrada>
      <div class="lock-screen" *ngIf="!checkingSession">
        <mat-card class="lock-card">
          <mat-card-content>
            <mat-icon class="lock-icon">lock</mat-icon>
            <h2>Caja Cerrada</h2>
            <p>Para vender, primero debes abrir tu caja.</p>
            <p>Toca el botón de abajo para empezar tu turno.</p>

            <div class="lock-actions">
              <button mat-raised-button color="primary" class="quick-open-btn" (click)="abrirCajaDirecto()" [disabled]="loading">
                <mat-icon>play_circle</mat-icon>
                {{ loading ? 'Abriendo...' : 'ABRIR CAJA AHORA' }}
              </button>
            </div>
          </mat-card-content>
        </mat-card>
      </div>
      <div class="lock-screen" *ngIf="checkingSession">
        <mat-card class="lock-card">
          <p>Verificando estado de la caja...</p>
        </mat-card>
      </div>
    </ng-template>
  `,
  styles: [`
    .pos-page { display: flex; flex-direction: column; gap: 18px; }

    /* Barra superior */
    .pos-topbar {
      display: flex; align-items: center; justify-content: space-between;
      gap: 16px; flex-wrap: wrap;
      background: var(--bg-card);
      border: 1px solid var(--border-color);
      border-radius: 18px;
      padding: 14px 20px;
      box-shadow: var(--luxury-shadow);
    }
    .pos-title { display: flex; align-items: center; gap: 14px; }
    .pos-title-icon { font-size: 34px; width: 34px; height: 34px; color: var(--primary-pink); }
    .pos-title h1 { margin: 0; font-size: 22px; font-weight: 800; color: var(--dark-text); }
    .caja-status {
      display: inline-flex; align-items: center; gap: 4px;
      font-size: 13px; font-weight: 700; color: #2e7d32; margin-top: 2px;
    }
    .caja-status mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .caja-status.caja-closed { color: #ef6c00; }
    .pos-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .pos-actions .close-box-btn { border-color: #f44336 !important; color: #f44336 !important; font-weight: 700; }
    .pos-actions .close-box-btn:hover { background: #ffebee !important; }

    .venta-grid {
      display: grid;
      grid-template-columns: 1fr 380px;
      gap: 20px;
      align-items: start;
    }
    .pink-card {
      border-radius: 20px;
      border: 1px solid var(--border-color);
      background: var(--bg-card);
      box-shadow: var(--luxury-shadow);
    }
    .step-card { padding-bottom: 8px; }

    /* Cabecera de tarjeta con paso numerado */
    .card-head { display: flex; align-items: center; gap: 14px; padding: 20px 20px 6px; }
    .step-badge {
      width: 42px; height: 42px; border-radius: 50%;
      background: var(--vibrant-gradient);
      color: #fff; display: grid; place-items: center;
      font-weight: 800; font-size: 20px; flex-shrink: 0;
      box-shadow: 0 4px 12px rgba(216, 27, 96, 0.3);
    }
    .head-text h2 { margin: 0; font-size: 19px; font-weight: 800; color: var(--dark-text); }
    .head-text p { margin: 2px 0 0; font-size: 13px; color: var(--subtle-text); }

    .total-card {
      background: #ffffff;
      color: #333333;
      border-radius: 24px;
      padding: 8px 20px 24px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.05);
      border: 1px solid #e0e0e0;
    }
    .summary-head { padding-left: 4px; padding-right: 4px; }
    .summary-section { position: sticky; top: 20px; }

    .total-row {
      display: flex;
      flex-direction: column;
      padding: 18px 0 10px;
      text-align: center;
    }
    .total-row .label { font-size: 14px; opacity: 0.9; }
    .total-row .value { font-size: 48px; font-weight: 800; color: var(--primary-pink); line-height: 1.1; }
    .edit-factura { font-size: 18px; font-weight: 800; color: #333; margin-bottom: 4px; }

    .items-count { text-align: center; padding: 10px 0; font-size: 13px; color: var(--subtle-text); }

    .payment-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-top: 4px; }
    .pay-btn {
      display: flex; flex-direction: column; align-items: center; gap: 6px;
      padding: 14px 8px; border-radius: 14px; cursor: pointer;
      background: #fafafa; border: 2px solid #e6e6e6;
      font-weight: 700; font-size: 14px; color: #555;
      transition: all 0.2s;
    }
    .pay-btn mat-icon { font-size: 28px; width: 28px; height: 28px; color: #888; }
    .pay-btn:hover { border-color: #f3c1d4; background: #fff5f8; }
    .pay-btn.selected {
      border-color: var(--primary-pink);
      background: #fce4ec;
      color: var(--primary-pink);
      box-shadow: 0 4px 14px rgba(216, 27, 96, 0.2);
    }
    .pay-btn.selected mat-icon { color: var(--primary-pink); }

    .checkout-btn {
      width: 100%;
      height: 65px;
      margin-top: 22px;
      background: var(--primary-pink) !important;
      color: white !important;
      font-weight: 800;
      font-size: 20px;
      border-radius: 18px;
      box-shadow: 0 4px 15px rgba(216, 27, 96, 0.3);
      letter-spacing: 1px;
      text-transform: uppercase;
    }
    .checkout-btn:disabled { opacity: 0.5; box-shadow: none; }
    .disabled-hint {
      display: flex; align-items: center; gap: 6px; justify-content: center;
      margin-top: 10px; font-size: 13px; font-weight: 600; color: #ef6c00;
      text-align: center;
    }
    .disabled-hint mat-icon { font-size: 18px; width: 18px; height: 18px; }

    .payment-title {
      font-size: 15px;
      font-weight: 700;
      color: #333333;
      text-align: left;
      margin-top: 20px;
      margin-bottom: 8px;
      padding-left: 2px;
    }
    ::ng-deep .dark-option-text { color: #333333 !important; font-weight: 600; }
    ::ng-deep mat-datepicker-toggle,
    ::ng-deep .mat-datepicker-toggle,
    ::ng-deep mat-datepicker-toggle button,
    ::ng-deep mat-datepicker-toggle mat-icon,
    ::ng-deep .mat-datepicker-toggle-default-icon { color: var(--primary-pink) !important; }

    ::ng-deep .pink-datepicker { background: #ffffff !important; border-radius: 12px; overflow: hidden; box-shadow: 0 5px 20px rgba(0,0,0,0.2) !important; }
    ::ng-deep .pink-datepicker .mat-datepicker-content,
    ::ng-deep .pink-datepicker .mat-calendar,
    ::ng-deep .pink-datepicker .mat-mdc-calendar { background: #ffffff !important; color: #333333 !important; }
    ::ng-deep .pink-datepicker .mat-calendar-body-cell-content { color: #333333 !important; font-weight: 500; }
    ::ng-deep .pink-datepicker .mat-calendar-table-header { color: #C2185B !important; font-weight: bold; }
    ::ng-deep .pink-datepicker .mat-calendar-body-selected { background-color: #e91e63 !important; color: white !important; font-weight: bold; }
    ::ng-deep .pink-datepicker .mat-calendar-body-today:not(.mat-calendar-body-selected) { border-color: #e91e63 !important; }
    ::ng-deep .pink-datepicker .mat-calendar-body-disabled > .mat-calendar-body-cell-content:not(.mat-calendar-body-selected) { color: rgba(0,0,0,0.38) !important; }
    ::ng-deep .pink-datepicker .mat-calendar-body-cell:not(.mat-calendar-body-disabled):hover > .mat-calendar-body-cell-content:not(.mat-calendar-body-selected) { background: rgba(233,30,99,0.12) !important; }
    ::ng-deep .pink-datepicker .mat-calendar-header { color: #C2185B !important; }
    ::ng-deep .pink-datepicker .mat-calendar-period-button span, 
    ::ng-deep .pink-datepicker .mat-calendar-period-button { color: #C2185B !important; font-weight: 800; }
    ::ng-deep .pink-datepicker .mat-calendar-body-label { color: transparent !important; font-size: 0 !important; }
    ::ng-deep .pink-datepicker .mat-calendar-controls { margin-top: 5px; }
    ::ng-deep .pink-datepicker .mat-calendar-arrow { fill: #C2185B !important; }
    ::ng-deep .pink-datepicker .mat-icon-button { color: #C2185B !important; }
    ::ng-deep .pink-datepicker .mat-calendar-previous-button, ::ng-deep .pink-datepicker .mat-calendar-next-button { color: #C2185B !important; }

    .search-bar { display: flex; align-items: baseline; }
    .flex-grow { flex-grow: 1; }
    .margin-top { margin-top: 20px; }
    .full-width { width: 100%; }

    /* Chips de categoría */
    .cat-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
    .cat-chip {
      padding: 8px 16px; border-radius: 20px; cursor: pointer;
      background: #f5f5f5; border: 1px solid #e0e0e0;
      font-size: 14px; font-weight: 600; color: #555;
      transition: all 0.2s;
    }
    .cat-chip:hover { background: #fff5f8; border-color: #f3c1d4; }
    .cat-chip.active { background: var(--primary-pink); border-color: var(--primary-pink); color: #fff; }

    /* Grid de productos */
    .product-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 14px;
      max-height: 460px;
      overflow-y: auto;
      padding: 4px;
    }
    .product-card {
      display: flex; flex-direction: column; gap: 6px;
      border: 1px solid var(--border-color);
      border-radius: 16px; padding: 10px;
      background: #fff;
      transition: transform 0.15s, box-shadow 0.15s;
    }
    .product-card:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(216, 27, 96, 0.12); }
    .product-card.sin-stock { opacity: 0.55; }
    .pc-img {
      height: 108px; border-radius: 12px; overflow: hidden;
      display: grid; place-items: center; background: #fafafa;
    }
    .pc-img img { width: 100%; height: 100%; object-fit: cover; cursor: pointer; }
    .pc-img mat-icon { font-size: 44px; width: 44px; height: 44px; color: #ccc; }
    .pc-name { font-weight: 700; font-size: 14px; color: var(--dark-text); line-height: 1.2; }
    .pc-ref { font-family: monospace; font-size: 12px; color: var(--subtle-text); }
    .pc-bottom { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: auto; }
    .pc-price { color: var(--primary-pink); font-weight: 800; font-size: 15px; }
    .add-btn { width: 100%; font-weight: 700; border-radius: 10px; }
    .add-btn mat-icon { font-size: 18px; width: 18px; height: 18px; margin-right: 4px; }

    .empty-search { padding: 40px; text-align: center; color: var(--subtle-text); }
    .empty-search mat-icon { font-size: 56px; width: 56px; height: 56px; color: #ccc; }
    .empty-search p { font-weight: 600; margin: 8px 0 2px; }
    .empty-search small { font-size: 12px; opacity: 0.8; }

    .qty-control { display: flex; align-items: center; gap: 5px; }
    .qty-control span { font-weight: 700; color: var(--primary-pink); min-width: 25px; text-align: center; }
    .empty-cart { padding: 40px; text-align: center; color: var(--dark-pink); opacity: 0.6; }
    .empty-cart mat-icon { font-size: 64px; width: 64px; height: 64px; }
    .empty-cart p { font-weight: 700; margin: 8px 0 2px; }
    .empty-cart small { font-size: 12px; }

    ::ng-deep table.mat-mdc-table { background: transparent !important; }
    ::ng-deep table.mat-mdc-table thead tr { background-color: #fff5f8 !important; }
    ::ng-deep th.mat-mdc-header-cell {
      color: var(--primary-pink) !important; font-weight: 700 !important;
      text-transform: uppercase; font-size: 12px; letter-spacing: 1px;
    }
    ::ng-deep td.mat-mdc-cell { color: var(--dark-text) !important; font-size: 15px; }
    .prod-cell { display: flex; align-items: center; gap: 10px; }
    .cart-talla { color: var(--primary-pink); font-weight: 700; }
    .cart-thumb { width: 40px; height: 40px; border-radius: 8px; object-fit: cover; cursor: pointer; transition: transform 0.2s; border: 1px solid #eee; }
    .cart-thumb:hover { transform: scale(1.1); box-shadow: 0 4px 10px rgba(0,0,0,0.15); }
    .cart-thumb-placeholder { width: 40px; height: 40px; font-size: 40px; color: #ccc; }

    /* Precio: solo lectura + edición explícita */
    .price-view { display: flex; align-items: center; gap: 4px; }
    .price-text { font-weight: 700; color: var(--dark-text); }
    .edit-price-btn { color: #b0b0b0; }
    .edit-price-btn:hover { color: var(--primary-pink); }
    .price-edit { display: flex; align-items: center; gap: 4px; }
    .price-field { width: 120px; }
    .price-field ::ng-deep input { text-align: right; font-weight: 700; }

    .stock-badge { font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 20px; white-space: nowrap; }
    .badge-ok { background: #e8f5e9; color: #2e7d32; }
    .badge-low { background: #fff8e1; color: #f57f17; }
    .badge-empty { background: #ffebee; color: #c62828; }

    /* Barra de deshacer */
    .undo-bar {
      display: flex; align-items: center; gap: 8px;
      margin-top: 12px; padding: 8px 12px;
      background: #fff3e0; border: 1px solid #ffe0b2; border-radius: 12px;
      color: #5d4037; font-size: 14px; font-weight: 600;
    }
    .undo-bar mat-icon { color: #ef6c00; }
    .undo-bar span { flex: 1; }

    .advanced-toggle { width: 100%; margin-top: 18px; color: var(--subtle-text); font-weight: 600; }
    .advanced-box { padding-top: 4px; }

    /* Estilos Pantalla Bloqueo */
    .lock-screen {
      display: flex;
      justify-content: center;
      align-items: center;
      height: 70vh;
    }
    .lock-card {
      text-align: center;
      padding: 40px;
      border-radius: 20px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.1);
      max-width: 450px;
      border-top: 8px solid var(--primary-pink);
    }
    .lock-icon {
      font-size: 80px;
      width: 80px;
      height: 80px;
      color: #f44336;
      margin-bottom: 20px;
    }
    .lock-card h2 {
      font-size: 28px;
      font-weight: 800;
      margin-bottom: 10px;
    }
    .lock-card p {
      color: #666;
      font-size: 16px;
      line-height: 1.5;
    }
    .lock-actions { margin-top: 30px; display: flex; flex-direction: column; gap: 10px; }
    .quick-open-btn { padding: 25px !important; font-weight: 800; border-radius: 12px; font-size: 16px; letter-spacing: 1px; }

    .cancel-edit-btn { width: 100%; margin-top: 10px; color: #666; }

    /* Calculadora de Efectivo */
    .cash-section { margin-top: 8px; text-align: left; }
    .cash-input { width: 100%; margin-top: 0; }
    ::ng-deep .cash-input input { font-size: 24px !important; font-weight: 800; text-align: center; color: #333; }
    ::ng-deep .cash-input.mat-mdc-form-field:not(.mat-mdc-form-field-should-float) .mat-mdc-input-element::placeholder,
    ::ng-deep .cash-input .mat-mdc-input-element::placeholder {
      color: #b5b5b5 !important;
      opacity: 1 !important;
      -webkit-text-fill-color: #b5b5b5 !important;
      font-size: 16px;
      font-weight: 600;
    }
    ::ng-deep .cash-input .mat-mdc-form-field-subscript-wrapper { display: none; }
    .quick-amounts-label {
      margin-top: 14px;
      font-size: 14px;
      font-weight: 700;
      color: #666;
      padding-left: 4px;
    }
    .quick-amounts { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-top: 8px; }
    .quick-amount-btn {
      border-radius: 12px;
      font-weight: 700;
      font-size: 15px;
      color: var(--primary-pink) !important;
      border-color: #f3c1d4 !important;
    }
    .quick-amount-btn.selected {
      background: #fce4ec !important;
      border-color: var(--primary-pink) !important;
    }
    .change-box {
      margin-top: 14px;
      padding: 14px 10px;
      border-radius: 16px;
      background: #e8f5e9;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
    }
    .change-label { font-size: 13px; font-weight: 800; letter-spacing: 1px; color: #2e7d32; }
    .change-value { font-size: 38px; font-weight: 800; color: #2e7d32; line-height: 1.1; }
    .change-hint { font-size: 11px; color: #55775a; margin-top: 4px; }
    .change-box.insufficient { background: #ffebee; }
    .change-box.insufficient .change-label,
    .change-box.insufficient .change-value { color: #c62828; }

    /* Responsive */
    @media (max-width: 1100px) {
      .venta-grid { grid-template-columns: 1fr; }
      .summary-section { position: static; }
    }
    @media (max-width: 768px) {
      .pos-topbar { flex-direction: column; align-items: stretch; }
      .pos-actions { justify-content: stretch; }
      .pos-actions button { flex: 1; }
      ::ng-deep .venta-grid table.mat-mdc-table { min-width: 0 !important; }
      ::ng-deep .venta-grid td.mat-mdc-cell,
      ::ng-deep .venta-grid th.mat-mdc-header-cell { padding: 8px 6px !important; }
      .product-grid { grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); }
      .total-row .value { font-size: 40px; }
    }
  `]
})
export class Ventas implements OnInit {
  searchControl = new FormControl('');
  fechaHistorica = new FormControl<Date | null>(null);
  vendedorSeleccionado = new FormControl<number | null>(null);
  loading = false;
  checkingSession = true;
  mostrarAvanzado = false;

  private todosLosProductos = signal<Producto[]>([]);
  productosFiltrados = signal<Producto[]>([]);
  categorias = signal<string[]>([]);
  categoriaSeleccionada = signal<string | null>(null);

  carrito = signal<ItemCarrito[]>([]);
  ultimoEliminado = signal<{ item: ItemCarrito; index: number } | null>(null);
  sesionActiva = signal<SesionTrabajo | null>(null);
  usuarios = signal<Usuario[]>([]);
  editMode = signal(false);
  facturaEnEdicion = signal('');
  ventaIdEnEdicion = signal<number | null>(null);
  descuentoActual = 0;
  displayedColumns: string[] = ['producto', 'precio', 'cantidad', 'subtotal', 'acciones'];

  private productoService = inject(ProductoService);
  private ventaService = inject(VentaService);
  private metodoPagoService = inject(MetodoPagoService);
  private authService = inject(AuthService);
  private sesionService = inject(SesionTrabajoService);
  private usuarioService = inject(UsuarioService);
  private toast = inject(ToastService);
  private dialog = inject(MatDialog);

  private undoTimer: any;

  @ViewChild('searchInput') searchInput?: ElementRef<HTMLInputElement>;

  metodosPago: MetodoPago[] = [];
  metodoPagoSeleccionado = 1;
  efectivoRecibido: number | null = null;

  private readonly copFormatter = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0
  });

  formatearCOP(valor: number): string {
    return this.copFormatter.format(isFinite(valor) ? valor : 0);
  }

  metodoSeleccionadoEsEfectivo(): boolean {
    const mp = this.metodosPago.find(m => m.id === this.metodoPagoSeleccionado);
    return !!mp && mp.nombre.toLowerCase().includes('efectivo');
  }

  iconoPago(nombre: string): string {
    const n = (nombre || '').toLowerCase();
    if (n.includes('efectivo')) return 'payments';
    if (n.includes('tarjeta') || n.includes('credito') || n.includes('crédito') || n.includes('debito') || n.includes('débito')) return 'credit_card';
    if (n.includes('nequi') || n.includes('daviplata') || n.includes('transfer') || n.includes('digital')) return 'smartphone';
    return 'account_balance_wallet';
  }

  recibidoNumerico(): number {
    const r = Number(this.efectivoRecibido);
    return isFinite(r) && r > 0 ? r : 0;
  }

  cambioADevolver(): number {
    return this.recibidoNumerico() - this.calcularTotal();
  }

  valorCambio(): number {
    return Math.abs(this.cambioADevolver());
  }

  // Botones rápidos según billetes colombianos: monto exacto + billetes que cubren el total
  montosRapidos(): number[] {
    const total = this.calcularTotal();
    if (total <= 0) return [];
    const billetes = [1000, 2000, 5000, 10000, 20000, 50000, 100000];
    const montos = new Set<number>([total]);
    billetes.forEach(b => {
      if (b >= total) montos.add(b);
    });
    return Array.from(montos).sort((a, b) => a - b).slice(0, 6);
  }

  isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  ngOnInit() {
    this.verificarCajaFuerte();
    this.cargarProductos();

    this.searchControl.valueChanges.subscribe(() => this.actualizarFiltro());

    this.metodoPagoService.obtenerTodos().subscribe(res => {
      this.metodosPago = res;
      if (res.length > 0) {
        const efectivo = res.find(m => m.nombre.toLowerCase().includes('efectivo'));
        this.metodoPagoSeleccionado = (efectivo ?? res[0]).id;
      }
    });

    if (this.isAdmin()) {
      this.usuarioService.obtenerTodos().subscribe(users => {
        this.usuarios.set(users.filter(u => u.activo));
      });
    }
  }

  private cargarProductos() {
    this.productoService.obtenerTodos().subscribe({
      next: (res) => {
        const activos = (res || []).filter(p => p.activo !== false);
        this.todosLosProductos.set(activos);

        const cats = Array.from(new Set(
          activos
            .map(p => p.categoriaNombre || p.categoria?.nombre)
            .filter((c): c is string => !!c)
        )).sort((a, b) => a.localeCompare(b));
        this.categorias.set(cats);

        this.actualizarFiltro();
      },
      error: () => this.toast.error('No se pudieron cargar los productos.', 'Error')
    });
  }

  private actualizarFiltro() {
    const term = String(this.searchControl.value || '').trim().toLowerCase();
    const cat = this.categoriaSeleccionada();

    // No mostrar productos hasta que se escriba (evita saturar la pantalla)
    if (term.length < 2) {
      this.productosFiltrados.set([]);
      return;
    }

    let lista = this.todosLosProductos().filter(p =>
      (p.nombre || '').toLowerCase().includes(term) ||
      (p.referencia || '').toLowerCase().includes(term)
    );
    if (cat) {
      lista = lista.filter(p => (p.categoriaNombre || p.categoria?.nombre) === cat);
    }
    this.productosFiltrados.set(lista);
  }

  hayBusqueda(): boolean {
    return String(this.searchControl.value || '').trim().length >= 2;
  }

  seleccionarCategoria(categoria: string | null) {
    this.categoriaSeleccionada.set(categoria);
    this.actualizarFiltro();
  }

  seleccionarProducto(producto: Producto) {
    const tallas = this.tallasConStockDisponible(producto);

    if (!producto.tallas || producto.tallas.length === 0) {
      // Producto legado sin variantes: se vende por stock total.
      this.finalizarSeleccion(producto, null);
      return;
    }

    if (tallas.length === 0) {
      this.toast.warning(`"${producto.nombre}" ya no tiene tallas con stock disponible.`, 'Sin stock');
      return;
    }

    if (tallas.length === 1) {
      this.finalizarSeleccion(producto, tallas[0]);
      return;
    }

    const ref = this.dialog.open(TallaSelectDialog, {
      width: '380px',
      data: { producto, tallas }
    });
    ref.afterClosed().subscribe((talla: TallaProducto | undefined) => {
      if (talla) this.finalizarSeleccion(producto, talla);
    });
  }

  private finalizarSeleccion(producto: Producto, talla: TallaProducto | null) {
    const agregado = this.agregarAlCarrito(producto, talla);
    if (!agregado) return;

    // Limpiar búsqueda y resultados para iniciar una nueva búsqueda
    this.searchControl.setValue('', { emitEvent: false });
    this.categoriaSeleccionada.set(null);
    this.productosFiltrados.set([]);
    this.enfocarBuscador();
  }

  private enfocarBuscador() {
    setTimeout(() => this.searchInput?.nativeElement?.focus(), 0);
  }

  agregarPorReferencia() {
    const term = String(this.searchControl.value || '').trim().toLowerCase();
    if (!term) return;

    const exacto = this.todosLosProductos().find(p => (p.referencia || '').toLowerCase() === term);
    if (exacto) {
      this.seleccionarProducto(exacto);
    } else {
      this.toast.warning('No encontramos esa referencia. Revisa el código.', 'Producto no encontrado');
    }
  }

  verificarCajaFuerte() {
    const userId = this.authService.getCurrentUser()?.id;
    if (!userId) {
      this.checkingSession = false;
      return;
    }

    this.sesionService.obtenerSesionActiva(userId).subscribe({
      next: (sesion) => {
        this.sesionActiva.set(sesion);
        this.checkingSession = false;
      },
      error: () => {
        this.sesionActiva.set(null);
        this.checkingSession = false;
      }
    });
  }

  abrirImagen(url: string) {
    if (!url) return;
    this.dialog.open(ImagePreviewDialog, {
      data: url,
      panelClass: 'image-preview-dialog-panel',
      maxWidth: '90vw',
      maxHeight: '90vh'
    });
  }

  private mismaLinea(item: ItemCarrito, productoId?: number, tallaId?: number | null): boolean {
    return item.id === productoId && (item.tallaId ?? null) === (tallaId ?? null);
  }

  agregarAlCarrito(producto: Producto, talla?: TallaProducto | null): boolean {
    const stock = talla ? Number(talla.stockActual) : Number(producto.stockActual);
    const etiqueta = talla ? `${producto.nombre} (talla ${talla.talla})` : producto.nombre;

    if (!stock || stock <= 0) {
      this.toast.warning(`"${etiqueta}" no tiene stock disponible.`, 'Sin stock');
      return false;
    }

    const actual = this.carrito();
    const tallaId = talla?.id ?? null;
    const index = actual.findIndex(p => this.mismaLinea(p, producto.id, tallaId));
    let nuevaCant = 1;

    if (index >= 0) {
      if (actual[index].cantidadVenta >= stock) {
        this.toast.warning(`No puedes agregar más de ${stock} unidades de "${etiqueta}".`, 'Límite de stock');
        return false;
      }
      actual[index].cantidadVenta += 1;
      nuevaCant = actual[index].cantidadVenta;
      this.carrito.set([...actual]);
    } else {
      this.carrito.set([...actual, {
        ...producto,
        stockActual: stock,
        tallaId: talla?.id,
        talla: talla?.talla ?? producto.talla,
        cantidadVenta: 1,
        precioUnitario: producto.precioVenta,
        editandoPrecio: false
      }]);
    }

    if (nuevaCant >= stock) {
      this.toast.warning(`Último en stock: ${etiqueta} (${stock} und.)`, 'Última unidad');
    } else {
      this.toast.success(`Agregado: ${etiqueta}`, 'Añadido al carrito', 2000);
    }
    return true;
  }

  modificarCantidad(item: ItemCarrito, cambio: number) {
    if (cambio > 0) {
      this.agregarUnidad(item);
      return;
    }

    const actual = this.carrito();
    const index = actual.findIndex(p => this.mismaLinea(p, item.id, item.tallaId ?? null));
    if (index >= 0) {
      const nuevaCant = actual[index].cantidadVenta + cambio;
      if (nuevaCant > 0) {
        actual[index].cantidadVenta = nuevaCant;
        this.carrito.set([...actual]);
      } else {
        this.eliminarItem(actual[index]);
      }
    }
  }

  private agregarUnidad(item: ItemCarrito) {
    const tallas = this.tallasConStockDisponible(item);

    if (!item.tallas || item.tallas.length === 0) {
      this.incrementarLinea(item);
      return;
    }

    if (tallas.length === 0) {
      this.toast.warning(`"${item.nombre}" ya no tiene stock disponible en sus tallas.`, 'Sin stock');
      return;
    }

    if (tallas.length === 1) {
      const unica = tallas[0];
      if ((unica.id ?? null) === (item.tallaId ?? null)) {
        this.incrementarLinea(item);
      } else {
        this.agregarAlCarrito(item as Producto, unica);
      }
      return;
    }

    const producto = item as Producto;
    const ref = this.dialog.open(TallaSelectDialog, {
      width: '380px',
      data: { producto, tallas }
    });
    ref.afterClosed().subscribe((talla: TallaProducto | undefined) => {
      if (talla) this.agregarAlCarrito(producto, talla);
    });
  }

  private tallasConStockDisponible(producto: { id?: number; tallas?: TallaProducto[] }): TallaProducto[] {
    const carrito = this.carrito();
    return (producto.tallas || [])
      .filter(t => t.activo !== false && Number(t.stockActual) > 0)
      .filter(t => {
        const enCarrito = carrito
          .filter(l => l.id === producto.id && (l.tallaId ?? null) === (t.id ?? null))
          .reduce((sum, l) => sum + l.cantidadVenta, 0);
        return enCarrito < Number(t.stockActual);
      });
  }

  private incrementarLinea(item: ItemCarrito) {
    const actual = this.carrito();
    const index = actual.findIndex(p => this.mismaLinea(p, item.id, item.tallaId ?? null));
    if (index < 0) {
      return;
    }
    const linea = actual[index];
    if (linea.cantidadVenta >= linea.stockActual) {
      this.toast.warning(`Stock máximo alcanzado para "${linea.nombre}" (${linea.stockActual} und.).`, 'Límite de stock');
      return;
    }
    linea.cantidadVenta += 1;
    this.carrito.set([...actual]);
    if (linea.cantidadVenta === linea.stockActual) {
      this.toast.warning(`"${linea.nombre}" llegó al límite del stock (${linea.stockActual} und.).`, 'Última unidad');
    }
  }

  editarPrecio(item: ItemCarrito) {
    item.editandoPrecio = true;
    this.carrito.set([...this.carrito()]);
  }

  confirmarPrecio(item: ItemCarrito) {
    if (!isFinite(item.precioUnitario) || item.precioUnitario <= 0) {
      this.toast.error('El precio debe ser mayor a 0.', 'Precio inválido');
      return;
    }
    item.editandoPrecio = false;
    this.carrito.set([...this.carrito()]);
    this.toast.success(`Precio actualizado: ${this.formatearCOP(item.precioUnitario)}`, 'Precio cambiado', 2000);
  }

  eliminarItem(item: ItemCarrito) {
    const actual = this.carrito();
    const index = actual.findIndex(p => this.mismaLinea(p, item.id, item.tallaId ?? null));
    if (index < 0) return;

    const copia = { ...actual[index], editandoPrecio: false };
    this.ultimoEliminado.set({ item: copia, index });
    this.carrito.set(actual.filter(p => !this.mismaLinea(p, item.id, item.tallaId ?? null)));
    this.toast.info(`"${item.nombre}" se quitó del carrito.`, 'Producto eliminado');
    this.programarDescarteUndo();
  }

  deshacerEliminar() {
    const undo = this.ultimoEliminado();
    if (!undo) return;

    const actual = [...this.carrito()];
    actual.splice(Math.min(undo.index, actual.length), 0, undo.item);
    this.carrito.set(actual);
    this.ultimoEliminado.set(null);
    if (this.undoTimer) clearTimeout(this.undoTimer);
    this.toast.success(`"${undo.item.nombre}" volvió al carrito.`, 'Deshecho');
  }

  descartarUndo() {
    this.ultimoEliminado.set(null);
    if (this.undoTimer) clearTimeout(this.undoTimer);
  }

  private programarDescarteUndo() {
    if (this.undoTimer) clearTimeout(this.undoTimer);
    this.undoTimer = setTimeout(() => this.ultimoEliminado.set(null), 10000);
  }

  calcularTotal() {
    return this.carrito().reduce((acc, item) => acc + (item.precioUnitario * item.cantidadVenta), 0);
  }

  etiquetaCobrar(): string {
    return this.editMode() ? 'GUARDAR CAMBIOS' : `COBRAR ${this.formatearCOP(this.calcularTotal())}`;
  }

  motivoDeshabilitado(): string {
    if (this.loading) return 'Procesando la venta...';
    if (this.carrito().length === 0) return 'Agrega al menos un producto para cobrar.';
    if (!this.metodoPagoSeleccionado) return 'Elige cómo va a pagar el cliente.';
    return '';
  }

  finalizarVenta() {
    const sesion = this.sesionActiva();

    if (!this.isAdmin() && !sesion) {
      this.toast.error('Caja cerrada. Debes abrir una sesión de trabajo para vender.', 'Caja cerrada');
      return;
    }

    if (!this.editMode() && this.isAdmin() && !sesion && !this.vendedorSeleccionado.value) {
      this.toast.warning('Debes seleccionar un vendedor o abrir tu propia caja.', 'Acción requerida');
      return;
    }

    if (this.carrito().length === 0) {
      this.toast.warning('El carrito está vacío.', 'Nada que cobrar');
      return;
    }

    if (!this.metodoPagoSeleccionado) {
      this.toast.warning('Elige cómo va a pagar el cliente.', 'Falta el método de pago');
      return;
    }

    const precioInvalido = this.carrito().some(i => !isFinite(i.precioUnitario) || i.precioUnitario <= 0);
    if (precioInvalido) {
      this.toast.error('Revisa los precios del carrito: deben ser mayores a 0.', 'Precio inválido');
      return;
    }

    // Confirmación clara antes de registrar (evita errores de una vendedora nueva)
    const total = this.calcularTotal();
    let mensaje: string;

    if (this.editMode()) {
      mensaje = `¿Guardar los cambios de la factura ${this.facturaEnEdicion()}? Nuevo total: ${this.formatearCOP(total)}.`;
    } else {
      const metodo = this.metodosPago.find(m => m.id === this.metodoPagoSeleccionado)?.nombre || '—';
      mensaje = `Total a cobrar: ${this.formatearCOP(total)} · Pago: ${metodo}.`;
      if (this.metodoSeleccionadoEsEfectivo() && this.recibidoNumerico() > 0) {
        const cambio = this.cambioADevolver();
        mensaje += cambio >= 0
          ? ` Cambio a devolver: ${this.formatearCOP(cambio)}.`
          : ` ¡Faltan ${this.formatearCOP(Math.abs(cambio))} del pago!`;
      }
      mensaje += ' ¿Registrar la venta?';
    }

    this.dialog.open(SuccessDialog, {
      width: '440px',
      data: {
        icon: this.editMode() ? '💾' : '🧾',
        title: this.editMode() ? 'Confirmar cambios' : 'Confirmar cobro',
        message: mensaje,
        btnText: this.editMode() ? 'Sí, guardar' : 'Sí, cobrar',
        btnIcon: 'check_circle',
        showCancel: true
      }
    }).afterClosed().subscribe(ok => {
      if (ok) this.procesarVenta();
    });
  }

  private procesarVenta() {
    const sesion = this.sesionActiva();
    this.loading = true;

    let fhStr: string | undefined;
    if (this.fechaHistorica.value) {
      const d = new Date(this.fechaHistorica.value);
      const yr = d.getFullYear();
      const mo = String(d.getMonth() + 1).padStart(2, '0');
      const da = String(d.getDate()).padStart(2, '0');
      fhStr = `${yr}-${mo}-${da}`;
    }

    const request: any = {
      metodoPagoId: this.metodoPagoSeleccionado,
      descuento: this.editMode() ? this.descuentoActual : 0,
      detalles: this.carrito().map(item => ({
        productoId: item.id!,
        tallaId: item.tallaId,
        cantidad: item.cantidadVenta,
        precioUnitario: item.precioUnitario
      }))
    };

    if (sesion) {
      request.sesionId = sesion.id;
    }

    if (fhStr) {
      request.fechaHistorica = fhStr;
    }

    if (this.vendedorSeleccionado.value) {
      request.usuarioId = this.vendedorSeleccionado.value;
    }

    const agotados = this.carrito().filter(p => p.cantidadVenta >= p.stockActual).map(p => p.nombre);

    const obs = this.editMode()
      ? this.ventaService.actualizarVenta(this.ventaIdEnEdicion()!, request)
      : this.ventaService.procesarVenta(request);

    obs.subscribe({
      next: (res: any) => {
        if (this.editMode()) {
          this.dialog.open(SuccessDialog, {
            width: '420px',
            data: {
              icon: '🛍️',
              title: '¡Venta Actualizada!',
              message: 'La venta se ha actualizado correctamente.'
            }
          });
        } else {
          this.dialog.open(ReciboVentaDialog, {
            width: '400px',
            data: {
              venta: res,
              efectivoRecibido: this.metodoSeleccionadoEsEfectivo() && this.recibidoNumerico() > 0
                ? this.recibidoNumerico()
                : null
            }
          });
        }

        if (agotados.length > 0) {
          this.toast.warning(`Poner en reposición: ${agotados.join(', ')}`, 'Stock agotado');
        }

        this.carrito.set([]);
        this.efectivoRecibido = null;
        this.loading = false;
        this.editMode.set(false);
        this.ventaIdEnEdicion.set(null);
        this.descuentoActual = 0;
        this.ultimoEliminado.set(null);
      },
      error: (err: any) => {
        this.loading = false;
        this.toast.error('No se pudo procesar la venta: ' + (err.error?.message || 'Error del servidor'), 'Venta no registrada');
      }
    });
  }

  abrirHistorial() {
    const dialogRef = this.dialog.open(VentaHistorialDialog, {
      width: '800px'
    });

    dialogRef.afterClosed().subscribe(venta => {
      if (venta) {
        this.cargarVentaParaEdicion(venta);
      }
    });
  }

  cargarVentaParaEdicion(venta: any) {
    this.editMode.set(true);
    this.ventaIdEnEdicion.set(venta.id);
    this.facturaEnEdicion.set(venta.numeroFactura);
    this.metodoPagoSeleccionado = venta.metodoPagoId;
    this.vendedorSeleccionado.setValue(venta.usuarioId ?? null);
    this.descuentoActual = venta.descuento || 0;
    this.fechaHistorica.setValue(null);

    const items: ItemCarrito[] = venta.detalles.map((d: any) => {
      const producto = this.todosLosProductos().find(p => p.id === d.productoId);
      // Al editar, el backend devuelve primero el stock de esta venta; se suma para permitir mantener/ajustar cantidades.
      const tallasEdit = producto?.tallas?.map(t => ({
        ...t,
        stockActual: (Number(t.stockActual) || 0) + (t.id === d.tallaId ? d.cantidad : 0)
      }));
      const talla = tallasEdit?.find(t => t.id === d.tallaId);
      const stockBase = talla
        ? Number(talla.stockActual) || 0
        : (Number(producto?.stockActual) || 0) + d.cantidad;

      return {
        id: d.productoId,
        nombre: d.productoNombre || producto?.nombre || '',
        referencia: d.productoReferencia || producto?.referencia || '',
        precioCompra: producto?.precioCompra || 0,
        precioVenta: d.precioUnitario,
        stockActual: stockBase,
        stockMinimo: producto?.stockMinimo || 0,
        activo: producto?.activo !== false,
        categoriaId: producto?.categoriaId,
        categoriaNombre: d.categoriaNombre || producto?.categoriaNombre,
        tallaId: d.tallaId,
        talla: d.talla ?? talla?.talla,
        tallas: tallasEdit,
        precioUnitario: d.precioUnitario,
        cantidadVenta: d.cantidad,
        imagenUrl: producto?.imagenUrl || '',
        editandoPrecio: false
      };
    });

    this.carrito.set(items);
    this.toast.info(`Editando factura ${venta.numeroFactura}`, 'Modo edición');
  }

  cancelarEdicion() {
    this.editMode.set(false);
    this.ventaIdEnEdicion.set(null);
    this.facturaEnEdicion.set('');
    this.carrito.set([]);
    this.efectivoRecibido = null;
    this.metodoPagoSeleccionado = this.metodosPago[0]?.id || 1;
    this.vendedorSeleccionado.setValue(null);
    this.descuentoActual = 0;
    this.fechaHistorica.setValue(null);
  }

  abrirCajaDirecto() {
    const user = this.authService.getCurrentUser();
    if (!user) return;

    this.loading = true;
    this.sesionService.abrirSesion(user.id).subscribe({
      next: (sesion) => {
        this.sesionActiva.set(sesion);
        this.loading = false;
        this.toast.success('Ya puedes vender.', '¡Caja abierta con éxito!');
      },
      error: (err) => {
        this.loading = false;
        this.toast.error('No se pudo abrir la caja: ' + (err.error?.message || 'Error del servidor'), 'Error');
      }
    });
  }

  cerrarCajaDirecto() {
    const sesion = this.sesionActiva();
    if (!sesion) return;

    this.loading = true;
    this.sesionService.obtenerResumenCierre(sesion.id).subscribe({
      next: (resumen) => {
        this.loading = false;
        const dialogRef = this.dialog.open(ResumenCierreDialog, {
          width: '450px',
          disableClose: true,
          data: resumen
        });

        dialogRef.afterClosed().subscribe(confirm => {
          if (confirm) {
            this.loading = true;
            this.sesionService.cerrarSesion(sesion.id).subscribe({
              next: () => {
                this.sesionActiva.set(null);
                this.loading = false;
                this.toast.success('Caja cerrada con éxito.', '¡Caja cerrada!');
              },
              error: (err) => {
                this.loading = false;
                this.toast.error('No se pudo cerrar la caja: ' + (err.error?.message || 'Error del servidor'), 'Error');
              }
            });
          }
        });
      },
      error: (err) => {
        this.loading = false;
        this.toast.error('No se pudo obtener el resumen: ' + (err.error?.message || 'Error del servidor'), 'Error');
      }
    });
  }
}
