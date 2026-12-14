import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { CategoriaService, Categoria } from '../../categorias/categoria';
import { Producto } from '../producto';
import { CloudinaryService } from '../../cloudinary.service';
import { ToastService } from '../../shared/toast.service';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-producto-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatSlideToggleModule,
    MatIconModule
  ],
  template: `
    <h2 mat-dialog-title>{{ esEdicion ? 'Editar Producto' : 'Nuevo Producto' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form">
        <div class="form-grid">
          
          <div class="image-upload-container">
            <input type="file" #galleryInput (change)="onFileSelected($event)" accept="image/*" style="display: none;">
            <input type="file" #cameraInput (change)="onFileSelected($event)" accept="image/*" capture="environment" style="display: none;">
            
            <div class="image-preview" *ngIf="form.get('imagenUrl')?.value">
              <img [src]="form.get('imagenUrl')?.value" class="preview-img">
            </div>

            <div class="upload-buttons">
              <button mat-stroked-button color="primary" type="button" (click)="cameraInput.click()" [disabled]="uploading" class="upload-btn">
                <mat-icon>photo_camera</mat-icon>
                Tomar Foto
              </button>
              <button mat-stroked-button color="primary" type="button" (click)="galleryInput.click()" [disabled]="uploading" class="upload-btn">
                <mat-icon>photo_library</mat-icon>
                Subir de Galería
              </button>
            </div>
            <div *ngIf="uploading" class="uploading-text">
              <mat-icon class="spinner">sync</mat-icon> Subiendo imagen...
            </div>
          </div>

          <mat-form-field appearance="outline">
            <mat-label>Nombre del Producto</mat-label>
            <input matInput formControlName="nombre" placeholder="Ej: Sandalia Pink">
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Referencia (SKU)</mat-label>
            <input matInput formControlName="referencia" placeholder="Ej: SAN-001">
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Categoría</mat-label>
            <mat-select formControlName="categoriaId">
              <mat-option *ngFor="let cat of categorias" [value]="cat.id">
                {{cat.nombre}}
              </mat-option>
            </mat-select>
          </mat-form-field>

          <div class="row">
            <mat-form-field appearance="outline">
              <mat-label>Precio Compra</mat-label>
              <input matInput type="number" formControlName="precioCompra">
              <span matPrefix>$&nbsp;</span>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Precio Venta</mat-label>
              <input matInput type="number" formControlName="precioVenta">
              <span matPrefix>$&nbsp;</span>
            </mat-form-field>
          </div>

          <div class="row">
            <mat-form-field appearance="outline">
              <mat-label>Stock Mínimo</mat-label>
              <input matInput type="number" formControlName="stockMinimo">
            </mat-form-field>
          </div>

          <div class="tallas-section" formArrayName="tallas">
            <div class="tallas-head">
              <span class="tallas-label">Tallas y stock por talla</span>
              <button mat-stroked-button type="button" color="primary" (click)="agregarTalla()">
                <mat-icon>add</mat-icon> Agregar talla
              </button>
            </div>
            <div class="talla-row" *ngFor="let t of tallas.controls; let i = index" [formGroupName]="i">
              <input type="hidden" formControlName="id">
              <mat-form-field appearance="outline" class="talla-input">
                <mat-label>Talla</mat-label>
                <input matInput formControlName="talla" placeholder="Ej: 38">
              </mat-form-field>
              <mat-form-field appearance="outline" class="stock-input">
                <mat-label>Stock</mat-label>
                <input matInput type="number" min="0" formControlName="stockActual" [readOnly]="cargaCerrada">
              </mat-form-field>
              <button mat-icon-button color="warn" type="button" (click)="quitarTalla(i)" [disabled]="tallas.length <= 1">
                <mat-icon>delete_outline</mat-icon>
              </button>
            </div>
            <p class="tallas-hint" *ngIf="cargaCerrada">El stock por talla se gestiona desde el módulo Compras.</p>
          </div>

          <mat-form-field appearance="outline">
            <mat-label>Descripción Corta</mat-label>
            <textarea matInput formControlName="descripcion" placeholder="Detalles del material, estilo, etc." rows="2"></textarea>
          </mat-form-field>

          <mat-slide-toggle formControlName="activo">Producto Activo</mat-slide-toggle>
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="onCancel()">Cancelar</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid" (click)="onSave()">Guardar</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form-grid { display: flex; flex-direction: column; gap: 4px; padding-top: 10px; }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .image-upload-container { display: flex; flex-direction: column; gap: 12px; margin-bottom: 20px; align-items: center; background: rgba(216, 27, 96, 0.03); padding: 16px; border-radius: 16px; border: 1px dashed var(--primary-pink); }
    .image-preview { width: 100%; display: flex; justify-content: center; }
    .preview-img { max-width: 150px; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); border: 2px solid white; object-fit: cover; }
    .upload-buttons { display: flex; gap: 8px; width: 100%; }
    .upload-btn { flex: 1; font-weight: 600; padding: 6px 0; border-width: 2px; }
    .uploading-text { display: flex; align-items: center; gap: 8px; color: var(--primary-pink); font-weight: 500; font-size: 14px; margin-top: 4px; }
    .spinner { animation: spin 1s linear infinite; }
    @keyframes spin { 100% { transform: rotate(360deg); } }
    .tallas-section { background: rgba(216, 27, 96, 0.03); border: 1px dashed var(--primary-pink); border-radius: 16px; padding: 12px; margin-bottom: 8px; }
    .tallas-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; gap: 8px; }
    .tallas-label { font-weight: 700; color: var(--primary-pink); font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; }
    .talla-row { display: grid; grid-template-columns: 1fr 110px 40px; gap: 8px; align-items: center; }
    .talla-input, .stock-input { width: 100%; }
    .tallas-hint { margin: 0 0 4px 4px; font-size: 12px; color: #999; }
  `]
})
export class ProductoDialog implements OnInit {
  private fb = inject(FormBuilder);
  private categoriaService = inject(CategoriaService);
  private cloudinaryService = inject(CloudinaryService);
  private snackBar = inject(ToastService);
  dialogRef = inject(MatDialogRef<ProductoDialog>);
  private rawData = inject(MAT_DIALOG_DATA);

  readonly producto: Producto | null =
    this.rawData && typeof this.rawData === 'object' && 'producto' in this.rawData
      ? this.rawData.producto
      : this.rawData;
  readonly cargaCerrada: boolean = !!this.rawData?.cargaCerrada;
  readonly esEdicion: boolean = !!this.producto?.id;

  categorias: Categoria[] = [];
  uploading = false;

  form: FormGroup = this.fb.group({
    nombre: [this.producto?.nombre || '', Validators.required],
    referencia: [this.producto?.referencia || '', Validators.required],
    categoriaId: [this.producto?.categoriaId || this.producto?.categoria?.id || '', Validators.required],
    precioCompra: [this.producto?.precioCompra || 0, [Validators.required, Validators.min(0)]],
    precioVenta: [this.producto?.precioVenta || 0, [Validators.required, Validators.min(0)]],
    stockActual: [{ value: this.producto?.stockActual || 0, disabled: this.cargaCerrada }, [Validators.min(0)]],
    stockMinimo: [this.producto?.stockMinimo || 1, [Validators.required, Validators.min(0)]],
    activo: [this.producto?.activo ?? true],
    imagenUrl: [this.producto?.imagenUrl || ''],
    talla: [this.producto?.talla || ''],
    tallas: this.fb.array(this.construirTallas()),
    descripcion: [this.producto?.descripcion || '']
  });

  get tallas(): FormArray {
    return this.form.get('tallas') as FormArray;
  }

  private construirTallas(): FormGroup[] {
    const existentes = this.producto?.tallas;
    if (existentes && existentes.length > 0) {
      return existentes.map(t => this.fb.group({
        id: [t.id ?? null],
        talla: [t.talla, Validators.required],
        stockActual: [{ value: t.stockActual ?? 0, disabled: this.cargaCerrada }, [Validators.min(0)]]
      }));
    }
    // Compatibilidad: si el producto viejo solo tiene el string "36,37,38", se parte.
    const legacy = this.producto?.talla;
    if (legacy) {
      const tallas = Array.from(new Set(legacy.split(',').map(x => x.trim()).filter(Boolean)));
      return tallas.map(t => this.fb.group({
        id: [null],
        talla: [t, Validators.required],
        stockActual: [{ value: 0, disabled: this.cargaCerrada }, [Validators.min(0)]]
      }));
    }
    return [this.crearGrupoTalla('')];
  }

  private crearGrupoTalla(talla: string): FormGroup {
    return this.fb.group({
      id: [null],
      talla: [talla, Validators.required],
      stockActual: [{ value: 0, disabled: this.cargaCerrada }, [Validators.min(0)]]
    });
  }

  agregarTalla() {
    this.tallas.push(this.crearGrupoTalla(''));
  }

  quitarTalla(index: number) {
    if (this.tallas.length > 1) {
      this.tallas.removeAt(index);
    }
  }

  ngOnInit() {
    this.categoriaService.obtenerTodas().subscribe((res: Categoria[]) => this.categorias = res);
  }

  onCancel() { this.dialogRef.close(); }

  onSave() {
    if (this.form.valid) {
      this.dialogRef.close(this.form.getRawValue());
    }
  }

  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (file) {
      this.uploading = true;
      this.cloudinaryService.uploadImage(file).subscribe({
        next: (res: any) => {
          const url = res.secure_url || res.url;
          this.form.patchValue({ imagenUrl: url });
          this.uploading = false;
          this.snackBar.success('La imagen se subió a la nube correctamente.', 'Imagen subida');
        },
        error: (err) => {
          console.error('Error al subir imagen', err);
          this.uploading = false;
          let msj = 'Hubo un error al subir la imagen. Intenta de nuevo.';
          if (err.status === 403 || err.status === 401) msj = 'No tienes permiso para subir fotos.';
          else if (err.status === 500) msj = 'Error en el servidor de Cloudinary (Verifica las credenciales).';
          this.snackBar.error(msj, 'No se pudo subir la imagen');
        }
      });
    }
  }
}

