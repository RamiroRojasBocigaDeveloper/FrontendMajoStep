import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { provideNativeDateAdapter } from '@angular/material/core';
import { Producto, ProductoService } from '../../productos/producto';
import { ProductoDialog } from '../../productos/producto-dialog/producto-dialog';
import { ToastService } from '../../shared/toast.service';
import { CompraMercanciaRequest, MetodoPagoCompra } from '../compra-mercancia';

@Component({
  selector: 'app-compra-mercancia-dialog',
  standalone: true,
  providers: [provideNativeDateAdapter()],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatIconModule,
    MatDatepickerModule
  ],
  template: `
    <h2 mat-dialog-title class="dialog-title">
      <span>Nueva compra de mercancía</span>
      <button mat-icon-button type="button" class="close-btn" (click)="cancelar()" aria-label="Cerrar">
        <mat-icon>close</mat-icon>
      </button>
    </h2>

    <mat-dialog-content>
      <form [formGroup]="form" class="compra-form">
        <div class="grid-2">
          <mat-form-field appearance="outline">
            <mat-label>Fecha de la compra</mat-label>
            <input matInput [matDatepicker]="picker" formControlName="fecha">
            <mat-datepicker-toggle matIconSuffix [for]="picker"></mat-datepicker-toggle>
            <mat-datepicker #picker></mat-datepicker>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Método de pago</mat-label>
            <mat-select formControlName="metodoPago">
              <mat-option value="EFECTIVO">Efectivo</mat-option>
              <mat-option value="TRANSFERENCIA">Transferencia</mat-option>
            </mat-select>
          </mat-form-field>
        </div>

        <div class="grid-2">
          <mat-form-field appearance="outline">
            <mat-label>Proveedor (opcional)</mat-label>
            <input matInput formControlName="proveedor" maxlength="150">
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Descripción (opcional)</mat-label>
            <input matInput formControlName="descripcion" maxlength="200">
          </mat-form-field>
        </div>

        <div class="aviso">
          <mat-icon>info</mat-icon>
          <span>
            Esta compra <strong>no afecta la caja del vendedor</strong>. Actualiza el stock y el costo,
            y descuenta del capital disponible del almacén. Si indicas el precio de venta, también
            se actualiza en el producto.
          </span>
        </div>

        <div class="lineas-head">
          <div>
            <span class="eyebrow">Productos</span>
            <h3>Detalle de la compra</h3>
          </div>
          <div class="head-actions">
            <button mat-stroked-button type="button" class="new-prod-btn" (click)="crearNuevoProducto()">
              <mat-icon>add_circle_outline</mat-icon> Nuevo producto
            </button>
            <button mat-stroked-button type="button" class="add-btn" (click)="agregarLinea()">
              <mat-icon>add</mat-icon> Agregar fila
            </button>
          </div>
        </div>

        <div class="carga-info" *ngIf="cargandoProductos">
          <mat-icon>hourglass_empty</mat-icon>
          <span>Cargando productos…</span>
        </div>

        <div class="carga-error" *ngIf="errorProductos">
          <mat-icon>error_outline</mat-icon>
          <span>{{ errorProductos }}</span>
          <button mat-stroked-button type="button" (click)="cargarProductos()">
            <mat-icon>refresh</mat-icon> Reintentar
          </button>
        </div>

        <div class="carga-info" *ngIf="!cargandoProductos && !errorProductos && productos.length === 0">
          <mat-icon>inventory_2</mat-icon>
          <span>No hay productos activos para comprar.</span>
        </div>

        <div formArrayName="lineas" class="lineas">
          <div class="linea" *ngFor="let linea of lineas.controls; let i = index" [formGroupName]="i">
            <div class="linea-num">{{ i + 1 }}</div>

            <mat-form-field appearance="outline" class="producto-field">
              <mat-label>Producto</mat-label>
              <input matInput formControlName="producto"
                     [matAutocomplete]="autoProd"
                     placeholder="Escribe nombre o referencia"
                     (input)="onProductoInput(i)">
              <mat-autocomplete #autoProd="matAutocomplete"
                                [displayWith]="mostrarProducto"
                                (optionSelected)="onProductoSeleccionado(i, $event.option.value)">
                <mat-option *ngFor="let p of productosFiltrados(linea.value.producto)" [value]="p">
                  {{ p.nombre }} ({{ p.referencia }}) · stock {{ p.stockActual }}
                </mat-option>
              </mat-autocomplete>
            </mat-form-field>

            <button mat-icon-button type="button" class="add-talla-btn"
                    [disabled]="!linea.value.productoId"
                    (click)="agregarMismaReferencia(i)"
                    title="Agregar otra talla de este producto"
                    aria-label="Agregar otra talla de este producto">
              <mat-icon>playlist_add</mat-icon>
            </button>

            <button mat-icon-button type="button" class="remove-btn"
                    [disabled]="lineas.length === 1"
                    (click)="quitarLinea(i)" aria-label="Quitar producto">
              <mat-icon>delete_outline</mat-icon>
            </button>

            <div class="linea-campos">
              <mat-form-field appearance="outline" floatLabel="always" class="talla-field">
                <mat-label>Talla</mat-label>
                <input matInput formControlName="talla"
                       [matAutocomplete]="autoTalla"
                       placeholder="Elige o escribe una nueva"
                       (input)="onTallaInput(i)">
                <mat-autocomplete #autoTalla="matAutocomplete"
                                  [displayWith]="mostrarTalla"
                                  (optionSelected)="onTallaSeleccionada(i, $event.option.value)">
                  <mat-option *ngFor="let t of tallasDe(linea.value.productoId)" [value]="t">
                    {{ t.talla }} · stock {{ t.stockActual }}
                  </mat-option>
                </mat-autocomplete>
              </mat-form-field>

              <mat-form-field appearance="outline" floatLabel="always">
                <mat-label>Cantidad</mat-label>
                <input matInput type="number" min="1" formControlName="cantidad">
              </mat-form-field>

              <mat-form-field appearance="outline" floatLabel="always">
                <mat-label>Costo unitario</mat-label>
                <input matInput type="number" min="1" formControlName="costoUnitario">
                <span matTextPrefix>$&nbsp;</span>
              </mat-form-field>

              <mat-form-field appearance="outline" floatLabel="always">
                <mat-label>Precio de venta</mat-label>
                <input matInput type="number" min="0" formControlName="precioVenta">
                <span matTextPrefix>$&nbsp;</span>
                <mat-hint>Opcional</mat-hint>
              </mat-form-field>

              <div class="subtotal">
                <span>Subtotal</span>
                <strong>{{ subtotalLinea(i) | currency:'COP':'symbol':'1.0-0' }}</strong>
              </div>
            </div>
          </div>
        </div>

        <div class="total-row">
          <span>Total de la compra</span>
          <strong>{{ total() | currency:'COP':'symbol':'1.0-0' }}</strong>
        </div>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions class="acciones">
      <button mat-stroked-button type="button" class="add-btn" (click)="agregarLinea()">
        <mat-icon>add</mat-icon> Agregar fila
      </button>
      <span class="spacer"></span>
      <button mat-button type="button" (click)="cancelar()">Cancelar</button>
      <button mat-flat-button class="save-btn" type="button"
              [disabled]="form.invalid || lineas.length === 0"
              (click)="guardar()">
        <mat-icon>shopping_basket</mat-icon> Registrar compra
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    mat-dialog-content { max-height: 60vh; overflow-y: auto; }
    .dialog-title { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .close-btn { margin-left: auto; color: #666; }
    .compra-form { display: flex; flex-direction: column; gap: 10px; padding-top: 8px; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    @media (max-width: 560px) { .grid-2 { grid-template-columns: 1fr; } }
    .aviso { display: flex; gap: 10px; align-items: flex-start; background: #fff8e1;
             border: 1px solid #ffe082; color: #8d6e63; border-radius: 10px; padding: 10px 12px;
             font-size: 0.82rem; line-height: 1.4; }
    .aviso mat-icon { color: #f57c00; font-size: 20px; width: 20px; height: 20px; flex-shrink: 0; }
    .lineas-head { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 4px; gap: 10px; }
    .head-actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .new-prod-btn { border-color: #2e7d32 !important; color: #2e7d32 !important; }
    .lineas-head h3 { margin: 0; font-size: 1.05rem; }
    .eyebrow { font-size: 0.72rem; text-transform: uppercase; color: #999; font-weight: 700; }
    .lineas { display: flex; flex-direction: column; gap: 6px; }
    .linea { display: grid; grid-template-columns: 28px minmax(0, 1fr) 40px 40px;
             grid-template-areas:
               "num producto addtalla remove"
               ". campos campos campos";
             gap: 6px 10px; align-items: start; background: #fafafa; border: 1px solid #eee;
             border-radius: 12px; padding: 10px 12px; }
    .linea-num { grid-area: num; width: 24px; height: 24px; border-radius: 50%;
                 background: var(--primary-pink); color: #fff; display: flex;
                 align-items: center; justify-content: center; align-self: center;
                 font-size: 0.75rem; font-weight: 800; }
    .producto-field { grid-area: producto; }
    .add-talla-btn { grid-area: addtalla; justify-self: end; align-self: center; color: #2e7d32; }
    .remove-btn { grid-area: remove; justify-self: end; align-self: center; color: #c62828; }
    .linea-campos { grid-area: campos; display: grid;
                    grid-template-columns: 110px 92px 160px 170px minmax(120px, 1fr);
                    gap: 10px; align-items: center; }
    @media (max-width: 680px) {
      .linea-campos { grid-template-columns: 1fr 1fr; }
    }
    .subtotal { display: flex; flex-direction: column; align-items: flex-end;
                font-size: 0.76rem; color: #777; justify-self: end; }
    .subtotal strong { font-size: 1rem; color: #2e7d32; }
    .total-row { display: flex; justify-content: space-between; align-items: center;
                 padding: 12px 16px; background: #fdf5f5; border-radius: 10px;
                 margin-top: 6px; font-weight: 700; color: #333; }
    .total-row strong { font-size: 1.25rem; color: var(--primary-pink); }
    .acciones { display: flex; align-items: center; justify-content: flex-end; gap: 8px;
                padding: 12px 16px; position: sticky; bottom: 0; background: #fff;
                border-top: 1px solid #eee; z-index: 2; }
    .acciones .spacer { flex: 1 1 auto; }
    .acciones .add-btn { border-color: #2e7d32 !important; color: #2e7d32 !important; }
    .save-btn { background: var(--primary-pink) !important; color: #fff !important; }
    .carga-info, .carga-error { display: flex; align-items: center; gap: 8px; border-radius: 10px;
                                padding: 8px 12px; font-size: 0.85rem; }
    .carga-info { background: #eef3fb; color: #4a5a72; }
    .carga-error { background: #fdecea; color: #b3261e; border: 1px solid #f5c2bd; }
    .carga-error span { flex: 1; }
    .carga-info mat-icon, .carga-error mat-icon { font-size: 20px; width: 20px; height: 20px; }
  `]
})
export class CompraMercanciaDialog implements OnInit {
  private fb = inject(FormBuilder);
  private productoService = inject(ProductoService);
  private dialog = inject(MatDialog);
  private toast = inject(ToastService);
  private dialogRef = inject(MatDialogRef<CompraMercanciaDialog>);

  productos: Producto[] = [];
  cargandoProductos = false;
  errorProductos = '';

  form: FormGroup = this.fb.group({
    fecha: [new Date(), Validators.required],
    proveedor: [''],
    metodoPago: ['EFECTIVO' as MetodoPagoCompra, Validators.required],
    descripcion: [''],
    lineas: this.fb.array([this.crearLinea()])
  });

  get lineas(): FormArray {
    return this.form.get('lineas') as FormArray;
  }

  ngOnInit() {
    this.cargarProductos();
  }

  cargarProductos(seleccionarId?: number) {
    this.cargandoProductos = true;
    this.errorProductos = '';
    this.productoService.obtenerTodos().subscribe({
      next: (res) => {
        this.productos = res.filter(p => p.activo !== false);
        this.cargandoProductos = false;
        if (seleccionarId && this.lineas.length > 0) {
          const idx = this.lineas.length - 1;
          const ultimaLinea = this.lineas.at(idx) as FormGroup;
          ultimaLinea.get('productoId')?.setValue(Number(seleccionarId));
          const producto = this.productos.find(p => p.id === Number(seleccionarId));
          if (producto) {
            ultimaLinea.get('producto')?.setValue(producto);
          }
          this.onProductoChange(idx);
        }
      },
      error: () => {
        this.productos = [];
        this.cargandoProductos = false;
        this.errorProductos = 'No se pudieron cargar los productos. Verifica tu conexión e inténtalo de nuevo.';
      }
    });
  }

  crearNuevoProducto() {
    const dialogRef = this.dialog.open(ProductoDialog, {
      width: '500px',
      data: { producto: null, cargaCerrada: true }
    });

    dialogRef.afterClosed().subscribe((result: any) => {
      if (!result) return;
      // El stock inicial se gestiona a través de la compra
      result.stockActual = 0;
      if (Array.isArray(result.tallas)) {
        result.tallas = result.tallas.map((t: any) => ({ ...t, stockActual: 0 }));
      }
      this.productoService.crear(result).subscribe({
        next: (nuevo) => {
          this.toast.success(`Producto "${nuevo.nombre}" creado exitosamente.`, 'Producto Creado');
          this.cargarProductos(nuevo.id);
        },
        error: (err) => {
          this.toast.error(this.mensajeError(err, 'No se pudo crear el producto'), 'Error');
        }
      });
    });
  }

  private crearLinea(): FormGroup {
    return this.fb.group({
      producto: [null],
      productoId: [null, Validators.required],
      talla: ['', Validators.required],
      tallaId: [null],
      cantidad: [1, [Validators.required, Validators.min(1)]],
      costoUnitario: [null, [Validators.required, Validators.min(1)]],
      precioVenta: [null, [Validators.min(0)]]
    });
  }

  tallasDe(productoId: number | null): { id?: number; talla: string; stockActual: number; activo?: boolean }[] {
    const producto = this.productos.find(p => p.id === Number(productoId));
    return (producto?.tallas || []).filter(t => t.activo !== false);
  }

  agregarLinea() {
    this.lineas.push(this.crearLinea());
  }

  agregarMismaReferencia(index: number) {
    const linea = this.lineas.at(index) as FormGroup;
    const producto = linea.get('producto')?.value;
    if (!producto || typeof producto !== 'object') {
      return;
    }
    this.lineas.push(this.crearLinea());
    const nueva = this.lineas.at(this.lineas.length - 1) as FormGroup;
    nueva.get('producto')?.setValue(producto);
    nueva.get('productoId')?.setValue(producto.id);
    this.onProductoChange(this.lineas.length - 1);
  }

  quitarLinea(index: number) {
    if (this.lineas.length > 1) {
      this.lineas.removeAt(index);
    }
  }

  onProductoChange(index: number) {
    const linea = this.lineas.at(index) as FormGroup;
    const productoId = Number(linea.get('productoId')?.value);
    const producto = this.productos.find(p => p.id === productoId);
    if (!producto) {
      return;
    }
    linea.get('costoUnitario')?.setValue(producto.precioCompra);
    linea.get('precioVenta')?.setValue(producto.precioVenta ?? null);
    const tallas = (producto.tallas || []).filter(t => t.activo !== false);
    const usadas = this.tallasUsadas(productoId, index);
    const libre = tallas.find(t => t.id != null && !usadas.has(Number(t.id)));
    linea.get('tallaId')?.setValue(libre ? libre.id : null);
    linea.get('talla')?.setValue(libre ? libre : '');
  }

  onProductoInput(index: number) {
    const linea = this.lineas.at(index) as FormGroup;
    const valor = linea.get('producto')?.value;
    if (!valor || typeof valor !== 'object') {
      linea.get('productoId')?.setValue(null);
      linea.get('tallaId')?.setValue(null);
      linea.get('talla')?.setValue('');
    }
  }

  onProductoSeleccionado(index: number, producto: Producto) {
    if (!producto || typeof producto !== 'object') {
      return;
    }
    const linea = this.lineas.at(index) as FormGroup;
    linea.get('productoId')?.setValue(producto.id);
    linea.get('producto')?.setValue(producto);
    this.onProductoChange(index);
  }

  onTallaSeleccionada(index: number, talla: any) {
    if (!talla || typeof talla !== 'object') {
      return;
    }
    const linea = this.lineas.at(index) as FormGroup;
    linea.get('tallaId')?.setValue(talla.id ?? null);
    linea.get('talla')?.setValue(talla);
  }

  onTallaInput(index: number) {
    const linea = this.lineas.at(index) as FormGroup;
    const valor = linea.get('talla')?.value;
    if (typeof valor === 'string') {
      linea.get('tallaId')?.setValue(null);
    }
  }

  mostrarTalla(valor: any): string {
    if (!valor) {
      return '';
    }
    if (typeof valor === 'string') {
      return valor;
    }
    return valor.talla ?? '';
  }

  productosFiltrados(valor: any): Producto[] {
    const texto = typeof valor === 'string' ? valor : this.mostrarProducto(valor);
    const termino = (texto || '').trim().toLowerCase();
    const activos = this.productos.filter(p => p.activo !== false);
    if (!termino) {
      return activos.slice(0, 50);
    }
    return activos.filter(p =>
      (p.nombre || '').toLowerCase().includes(termino) ||
      (p.referencia || '').toLowerCase().includes(termino)
    ).slice(0, 50);
  }

  mostrarProducto(valor: any): string {
    if (!valor) {
      return '';
    }
    if (typeof valor === 'string') {
      return valor;
    }
    return `${valor.nombre} (${valor.referencia})`;
  }

  private tallasUsadas(productoId: number, exceptoIndex: number): Set<number> {
    const usadas = new Set<number>();
    this.lineas.controls.forEach((control, idx) => {
      if (idx === exceptoIndex) {
        return;
      }
      const grupo = control as FormGroup;
      if (Number(grupo.get('productoId')?.value) === productoId) {
        const tallaId = grupo.get('tallaId')?.value;
        if (tallaId != null) {
          usadas.add(Number(tallaId));
        }
      }
    });
    return usadas;
  }

  subtotalLinea(index: number): number {
    const linea = this.lineas.at(index) as FormGroup;
    const cant = Number(linea.get('cantidad')?.value || 0);
    const costo = Number(linea.get('costoUnitario')?.value || 0);
    return cant * costo;
  }

  total(): number {
    return this.lineas.controls.reduce((sum, _, i) => sum + this.subtotalLinea(i), 0);
  }

  guardar() {
    if (this.form.invalid) return;

    const request: CompraMercanciaRequest = {
      fecha: this.formatearFecha(this.form.value.fecha),
      proveedor: this.limpiar(this.form.value.proveedor),
      descripcion: this.limpiar(this.form.value.descripcion),
      metodoPago: this.form.value.metodoPago,
      lineas: this.lineas.controls.map((control: any) => {
        const valorTalla = control.value.talla;
        let tallaId: number | undefined;
        let talla: string | undefined;
        if (valorTalla && typeof valorTalla === 'object') {
          tallaId = valorTalla.id != null ? Number(valorTalla.id) : undefined;
          talla = valorTalla.talla;
        } else if (typeof valorTalla === 'string' && valorTalla.trim()) {
          talla = valorTalla.trim();
        }
        return {
          productoId: Number(control.value.productoId),
          tallaId,
          talla,
          cantidad: Number(control.value.cantidad),
          costoUnitario: Number(control.value.costoUnitario),
          precioVenta: this.numeroOpcional(control.value.precioVenta)
        };
      })
    };

    this.dialogRef.close(request);
  }

  cancelar() {
    this.dialogRef.close();
  }

  private limpiar(valor: any): string | undefined {
    if (!valor) return undefined;
    const t = String(valor).trim();
    return t.length > 0 ? t : undefined;
  }

  private numeroOpcional(valor: any): number | undefined {
    if (valor === null || valor === undefined || valor === '') return undefined;
    const n = Number(valor);
    return isNaN(n) ? undefined : n;
  }

  private formatearFecha(fecha: any): string {
    if (!fecha) return new Date().toISOString().substring(0, 10);
    const d = new Date(fecha);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  private mensajeError(err: any, fallback: string): string {
    if (typeof err?.error === 'string' && err.error.trim().length > 0) {
      return err.error;
    }
    if (err?.error?.message) {
      return err.error.message;
    }
    if (err?.status === 403) {
      return 'Solo un administrador puede realizar esta acción.';
    }
    return fallback;
  }
}
