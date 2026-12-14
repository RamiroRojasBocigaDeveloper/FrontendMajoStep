import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { ProductoService, Producto } from '../productos/producto';
import { CategoriaService, Categoria } from '../categorias/categoria';
import { MovimientoInventarioService } from './inventario';
import { InventarioDialog } from './inventario-dialog/inventario-dialog';
import { ProductoDialog } from '../productos/producto-dialog/producto-dialog';
import { ConfiguracionInventarioService, ConfiguracionInventario } from './configuracion-inventario';
import { ImagePreviewDialog } from '../shared/image-preview-dialog';
import { SuccessDialog } from '../shared/success-dialog';
import { ToastService } from '../shared/toast.service';
import { colorPill, textoSobre } from '../shared/categoria-color';
import { AuthService } from '../auth/auth';

@Component({
  selector: 'app-inventarios',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTableModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatSelectModule,
    MatFormFieldModule,
    MatTooltipModule,
    MatInputModule
  ],
  template: `
    <mat-card class="header-card">
      <div class="header-content" style="display: flex; justify-content: space-between; align-items: center; width: 100%; flex-wrap: wrap; gap: 16px;">
        <div class="title-group">
          <h1>Inventario de Productos</h1>
          <p>Control de stock, precios y referencias de tu calzado - {{ productos().length }} productos en total</p>
        </div>
        <div class="actions-group" style="display: flex; gap: 16px; align-items: center; flex-wrap: wrap;">
          <mat-form-field appearance="outline" class="categoria-filter">
            <mat-label>Filtrar por Categoría</mat-label>
            <mat-select (selectionChange)="categoriaSeleccionada.set($event.value)">
              <mat-option [value]="null">Todas ({{ productos().length }})</mat-option>
              <mat-option *ngFor="let cat of categorias()" [value]="cat.id">
                {{ cat.nombre }} ({{ getCantidadPorCategoria(cat.id) }})
              </mat-option>
            </mat-select>
          </mat-form-field>
          <button mat-flat-button class="btn-finalizar-carga" *ngIf="(isAdmin() || isJefe()) && !cargaCerrada()" 
                  (click)="cerrarCargaInicial()" style="margin-top: -15px;" title="Finalizar la carga inicial del inventario">
            <mat-icon>lock</mat-icon> Finalizar inventario
          </button>
          <span *ngIf="cargaCerrada()" class="carga-chip" style="margin-top: -15px;">
            <mat-icon>lock</mat-icon> Inventario finalizado
          </span>
          <button mat-icon-button *ngIf="(isAdmin() || isJefe()) && cargaCerrada()" (click)="reabrirCargaInicial()"
                  style="margin-top: -15px;" matTooltip="Reabrir carga inicial">
            <mat-icon>lock_open</mat-icon>
          </button>
          <button mat-fab color="primary" (click)="abrirDialogoProducto()" style="margin-top: -15px;" title="Nuevo Producto" *ngIf="isAdmin() || isJefe()">
            <mat-icon>add</mat-icon>
          </button>
        </div>
      </div>
    </mat-card>

    <mat-card class="luxury-card search-bar-card">
      <mat-form-field appearance="outline" class="search-field">
        <mat-label>Buscar por nombre o referencia...</mat-label>
        <input matInput [ngModel]="terminoBusqueda()" (ngModelChange)="terminoBusqueda.set($event)" placeholder="Ej: Sandalia, CHV-001...">
        <mat-icon matSuffix>search</mat-icon>
      </mat-form-field>
      <span class="results-count" *ngIf="terminoBusqueda()">
        {{ productosFiltrados().length }} resultado(s) encontrado(s)
      </span>
    </mat-card>

    <mat-card class="luxury-card">
      <mat-card-content>
        <table mat-table [dataSource]="productosFiltrados()" class="full-width">
          <ng-container matColumnDef="referencia">
            <th mat-header-cell *matHeaderCellDef class="text-center"> Referencia </th>
            <td mat-cell *matCellDef="let p" class="text-center"> 
              <span class="ref-text">{{p.referencia}}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="nombre">
            <th mat-header-cell *matHeaderCellDef class="text-center"> Nombre </th>
            <td mat-cell *matCellDef="let p">
              <div class="prod-cell">
                <img *ngIf="p.imagenUrl" [src]="p.imagenUrl" class="thumb" (click)="abrirImagen(p.imagenUrl)" matTooltip="Ver foto ampliada">
                <mat-icon *ngIf="!p.imagenUrl" class="thumb-placeholder">image</mat-icon>
                <span>{{p.nombre}}</span>
              </div>
            </td>
          </ng-container>

          <ng-container matColumnDef="talla">
            <th mat-header-cell *matHeaderCellDef class="text-center"> Tallas </th>
            <td mat-cell *matCellDef="let p" class="text-center"> 
              <span class="talla-badge" *ngIf="p.tallas?.length">
                <ng-container *ngFor="let t of p.tallas; let last = last">
                  <ng-container *ngIf="t.activo !== false">{{ t.talla }}<small *ngIf="t.stockActual"> ({{ t.stockActual }})</small>{{ last ? '' : ' · ' }}</ng-container>
                </ng-container>
              </span>
              <span class="talla-badge" *ngIf="!p.tallas?.length">{{p.talla || 'N/A'}}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="categoria">
            <th mat-header-cell *matHeaderCellDef class="text-center"> Categoría </th>
            <td mat-cell *matCellDef="let p" class="text-center"> 
              <span class="category-pill"
                    [style.background-color]="bgCat(p.categoriaNombre)"
                    [style.color]="fgCat(p.categoriaNombre)">{{p.categoriaNombre || 'Sin Categoría'}}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="precio">
            <th mat-header-cell *matHeaderCellDef class="text-center"> Precio </th>
            <td mat-cell *matCellDef="let p" class="text-center"> {{p.precioVenta | currency:'COP':'symbol':'1.0-0'}} </td>
          </ng-container>

          <ng-container matColumnDef="stock">
            <th mat-header-cell *matHeaderCellDef class="text-center"> Stock </th>
            <td mat-cell *matCellDef="let p" class="text-center">
              <span [class.stock-low]="p.stockActual <= 5">
                {{p.stockActual}}
              </span>
            </td>
          </ng-container>

          <ng-container matColumnDef="estado">
            <th mat-header-cell *matHeaderCellDef class="text-center"> Estado </th>
            <td mat-cell *matCellDef="let p" class="text-center">
              <span *ngIf="p.stockActual <= 0" class="status-out-of-stock">Agotado</span>
              <span *ngIf="p.stockActual > 0" [class.status-active]="p.activo" [class.status-inactive]="!p.activo">
                {{ p.activo ? 'Disponible' : 'Inactivo' }}
              </span>
            </td>
          </ng-container>

          <ng-container matColumnDef="acciones">
            <th mat-header-cell *matHeaderCellDef class="text-center"> Acciones </th>
            <td mat-cell *matCellDef="let p" class="text-center">
              <div class="action-buttons-group">
                <button mat-stroked-button color="primary" (click)="abrirDialogoMovimiento(p)">
                  <mat-icon>inventory_2</mat-icon> Ingresar Stock
                </button>
                <button mat-stroked-button color="accent" (click)="abrirDialogoProducto(p)">
                  <mat-icon>edit_note</mat-icon> Editar Producto
                </button>
              </div>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns()"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns();"></tr>
        </table>

        <div *ngIf="loading" class="loading-state">
          Cargando inventario...
        </div>
      </mat-card-content>
    </mat-card>
  `,
  styles: [`
    .header-container {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
    }
    .header-container h1 {
      margin: 0;
      font-weight: 800;
      color: var(--dark-text);
    }
    .categoria-filter {
      width: 300px;
    }
    .search-bar-card {
      margin-bottom: 16px;
      padding: 12px 16px 0 16px;
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .search-field {
      flex: 1;
      width: 100%;
    }
    .results-count {
      font-size: 13px;
      color: var(--primary-pink);
      font-weight: 600;
      white-space: nowrap;
    }
    ::ng-deep .categoria-filter .mat-mdc-form-field-subscript-wrapper {
      display: none;
    }
    .luxury-card {
      border-radius: 20px;
      box-shadow: var(--luxury-shadow);
      border: 1px solid var(--border-color);
      overflow: hidden;
    }
    .full-width {
      width: 100%;
    }
    .stock-low {
      color: #f44336;
      font-weight: 700;
      background: #ffebee;
      padding: 2px 8px;
      border-radius: 4px;
    }
    .status-out-of-stock {
      background: #fff3e0;
      color: #ef6c00;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 700;
      border: 1px solid #ffe0b2;
    }
    .status-active {
      background: #e8f5e9;
      color: #2e7d32;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 700;
    }
    .status-inactive {
      background: #fafafa;
      color: #9e9e9e;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 700;
    }
    .loading-state {
      padding: 40px;
      text-align: center;
      color: var(--subtle-text);
    }
    ::ng-deep th.mat-mdc-header-cell {
      background: var(--bg-main) !important;
      color: var(--primary-pink) !important;
      font-weight: 800 !important;
      text-align: center !important;
      font-size: 15px !important;
    }
    .text-center { text-align: center !important; }
    code {
      background: #f5f5f5;
      padding: 2px 6px;
      border-radius: 4px;
      font-family: 'JetBrains Mono', monospace;
    }
    .prod-cell { display: flex; align-items: center; gap: 10px; }
    .thumb { width: 40px; height: 40px; border-radius: 8px; object-fit: cover; cursor: pointer; transition: transform 0.2s; border: 1px solid #eee; }
    .thumb:hover { transform: scale(1.1); box-shadow: 0 4px 10px rgba(0,0,0,0.15); }
    .thumb-placeholder { width: 40px; height: 40px; font-size: 40px; color: #ccc; }
    .talla-badge {
      background: #f3e5f5;
      color: #7b1fa2;
      padding: 6px 16px;
      border-radius: 12px;
      font-weight: 800;
      font-size: 16px;
      display: inline-block;
      box-shadow: 0 2px 4px rgba(123, 31, 162, 0.1);
    }
    .ref-text { 
      color: var(--primary-pink);
      font-weight: 700;
      letter-spacing: 0.5px;
      font-family: inherit;
      font-size: 15px;
    }
    .action-buttons-group { display: flex; gap: 8px; flex-wrap: wrap; }
    .action-buttons-group button { min-width: 140px; font-weight: 600; letter-spacing: 0.5px; border-width: 2px; }
    .btn-finalizar-carga {
      background: linear-gradient(135deg, #e91e63, #c2185b) !important;
      color: #ffffff !important;
      font-weight: 700 !important;
      border-radius: 999px !important;
      padding: 0 16px !important;
      height: 40px !important;
      box-shadow: 0 4px 12px rgba(233, 30, 99, 0.3) !important;
      transition: all 0.2s ease !important;
    }
    .btn-finalizar-carga:hover {
      box-shadow: 0 6px 16px rgba(233, 30, 99, 0.45) !important;
      transform: translateY(-1px);
    }
    .carga-chip {
      display: inline-flex; align-items: center; gap: 6px;
      background: #fff3e0; color: #b26a00; border: 1px solid #ffe0b2;
      padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 700;
    }
    .carga-chip mat-icon { font-size: 16px; width: 16px; height: 16px; }
  `]
})
export class Inventarios implements OnInit {
  private productoService = inject(ProductoService);
  private inventarioService = inject(MovimientoInventarioService);
  private categoriaService = inject(CategoriaService);
  private dialog = inject(MatDialog);
  private toast = inject(ToastService);
  private authService = inject(AuthService);
  private configuracionService = inject(ConfiguracionInventarioService);

  productos = signal<Producto[]>([]);
  categorias = signal<Categoria[]>([]);
  categoriaSeleccionada = signal<number | null>(null);
  configuracion = signal<ConfiguracionInventario | null>(null);
  cargaCerrada = computed(() => this.configuracion()?.cargaInicialCerrada === true);

  terminoBusqueda = signal<string>('');

  productosFiltrados = computed(() => {
    const prods = this.productos();
    const catId = this.categoriaSeleccionada();
    const term = this.terminoBusqueda().toLowerCase().trim();

    return prods.filter(p => {
      const pasaCategoria = (catId === null || catId === undefined)
        ? true
        : (p.categoriaId ?? p.categoria?.id) == catId;

      const pasaBusqueda = term.length < 2
        ? true
        : (p.nombre?.toLowerCase().includes(term) || p.referencia?.toLowerCase().includes(term));

      return pasaCategoria && pasaBusqueda;
    });
  });

  onBusquedaChange(value: string) {
    this.terminoBusqueda.set(value);
  }

  bgCat(nombre: string | undefined): string {
    if (!nombre) return '#e5e5e5';
    const i = this.categorias().findIndex(c => c.nombre === nombre);
    return colorPill(nombre, i < 0 ? 0 : i);
  }

  fgCat(nombre: string | undefined): string {
    if (!nombre) return '#555555';
    return textoSobre(this.bgCat(nombre));
  }

  getCantidadPorCategoria(catId: number | undefined): number {
    if (catId === undefined) return 0;
    return this.productos().filter(p => {
      const pCatId = p.categoriaId ?? p.categoria?.id;
      return pCatId == catId;
    }).length;
  }

  loading = false;
  
  displayedColumns = computed(() => {
    const columns = ['referencia', 'nombre', 'talla', 'categoria', 'precio', 'stock', 'estado'];
    if (this.isAdmin() || this.isJefe()) {
      columns.push('acciones');
    }
    return columns;
  });

  isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  isJefe(): boolean {
    return this.authService.isJefe();
  }


  ngOnInit() {
    this.cargarCategorias();
    this.cargarProductos();
    this.cargarConfiguracion();
  }

  cargarConfiguracion() {
    this.configuracionService.obtener().subscribe({
      next: (config) => this.configuracion.set(config),
      error: () => this.configuracion.set(null)
    });
  }

  cerrarCargaInicial() {
    const dialogRef = this.dialog.open(SuccessDialog, {
      width: '420px',
      disableClose: true,
      data: {
        icon: '🔒',
        title: 'Finalizar Inventario',
        message: '¿Cerrar la carga inicial del inventario? A partir de ahora el stock solo podrá aumentarse desde el módulo Compras.',
        btnText: 'Finalizar',
        btnIcon: 'lock',
        showCancel: true
      }
    });

    dialogRef.afterClosed().subscribe((confirmado) => {
      if (!confirmado) return;
      const hoy = new Date();
      const fechaCorte = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
      this.configuracionService.cerrarCargaInicial(fechaCorte).subscribe({
        next: (config) => {
          this.configuracion.set(config);
          this.toast.success('La carga inicial quedó cerrada. El stock ahora se gestiona desde Compras.', 'Inventario finalizado');
        },
        error: (err) => {
          const msg = err.error?.message || err.error || 'No se pudo cerrar la carga inicial';
          this.toast.error(msg, 'Error');
        }
      });
    });
  }

  reabrirCargaInicial() {
    const dialogRef = this.dialog.open(SuccessDialog, {
      width: '420px',
      disableClose: true,
      data: {
        icon: '🔓',
        title: 'Reabrir Carga Inicial',
        message: '¿Deseas reabrir la carga inicial? Podrás volver a editar el stock directamente desde Inventario.',
        btnText: 'Reabrir',
        btnIcon: 'lock_open',
        showCancel: true
      }
    });

    dialogRef.afterClosed().subscribe((confirmado) => {
      if (!confirmado) return;
      this.configuracionService.reabrirCargaInicial().subscribe({
        next: (config) => {
          this.configuracion.set(config);
          this.toast.success('La carga inicial quedó reabierta.', 'Carga inicial reabierta');
        },
        error: (err) => {
          const msg = err.error?.message || err.error || 'No se pudo reabrir la carga inicial';
          this.toast.error(msg, 'Error');
        }
      });
    });
  }

  cargarCategorias() {
    this.categoriaService.obtenerTodas().subscribe({
      next: (data) => this.categorias.set(data),
      error: () => console.error('Error al cargar categorías')
    });
  }

  cargarProductos() {
    this.loading = true;
    this.productoService.obtenerTodos().subscribe({
      next: (data) => {
        this.productos.set(data);
        this.loading = false;
      },
      error: () => {
        this.toast.error('No se pudo cargar el inventario.', 'Error');
        this.loading = false;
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

  abrirDialogoMovimiento(producto: Producto) {
    const dialogRef = this.dialog.open(InventarioDialog, {
      width: '400px',
      data: { producto }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.inventarioService.registrarMovimiento(result).subscribe({
          next: () => {
            this.toast.success('El stock se ha actualizado correctamente.', 'Movimiento registrado');
            this.cargarProductos();
          },
          error: (err) => {
            this.toast.error(err.error?.message || 'No se pudo registrar el movimiento', 'Error');
          }
        });
      }
    });
  }

  abrirDialogoProducto(producto?: Producto) {
    const dialogRef = this.dialog.open(ProductoDialog, {
      width: '500px',
      data: { producto: producto || null, cargaCerrada: this.cargaCerrada() }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        if (producto?.id) {
          this.productoService.actualizar(producto.id, result).subscribe({
            next: () => {
              this.toast.success(`Los cambios en ${result.nombre} se han guardado.`, 'Producto actualizado');
              this.cargarProductos();
            },
            error: (err) => {
              const msg = err.error?.message || err.error || 'No se pudo actualizar el producto';
              this.toast.error(msg, 'Error');
            }
          });
        } else {
          this.productoService.crear(result).subscribe({
            next: (nuevo) => {
              this.toast.success(`El producto ${nuevo.nombre} ya está en el inventario.`, 'Producto creado');
              this.cargarProductos();
            },
            error: (err) => {
              const msg = err.error?.message || err.error || 'No se pudo crear el producto';
              this.toast.error(msg, 'Error');
            }
          });
        }
      }
    });
  }
}
