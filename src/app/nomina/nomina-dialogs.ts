import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { SueldoPagado, TurnoTrabajado } from './nomina';

export interface UsuarioOpcion {
  id: number;
  nombre: string;
  rolNombre?: string;
  sueldoDiario?: number;
}

@Component({
  selector: 'app-turno-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule
  ],
  template: `
    <h2 mat-dialog-title>{{ data.turno ? 'Editar día trabajado' : 'Registrar día trabajado' }}</h2>
    <mat-dialog-content>
      <div class="form-grid">
        <mat-form-field appearance="outline">
          <mat-label>Vendedor</mat-label>
          <mat-select [(ngModel)]="usuarioId" (ngModelChange)="onUsuarioChange($event)">
            <mat-option *ngFor="let u of data.usuarios" [value]="u.id">{{ u.nombre }}</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Fecha trabajada</mat-label>
          <input matInput type="date" [(ngModel)]="fecha">
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Monto del turno</mat-label>
          <input matInput type="number" [(ngModel)]="monto">
          <span matPrefix>$&nbsp;</span>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Observación (opcional)</mat-label>
          <textarea matInput rows="2" [(ngModel)]="observacion" maxlength="255"></textarea>
        </mat-form-field>

        <ng-container *ngIf="!data.turno">
          <mat-checkbox [(ngModel)]="liquidarAhora">
            Liquidar este día al registrarlo (ya se pagó)
          </mat-checkbox>
          <mat-form-field appearance="outline" *ngIf="liquidarAhora">
            <mat-label>Fecha de pago</mat-label>
            <input matInput type="date" [(ngModel)]="fechaPago">
          </mat-form-field>
        </ng-container>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions class="acciones">
      <button mat-button (click)="dialogRef.close()">Cancelar</button>
      <button mat-flat-button color="primary" [disabled]="!esValido()" (click)="onGuardar()">
        <mat-icon>payments</mat-icon> {{ data.turno ? 'ACTUALIZAR' : 'REGISTRAR' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form-grid { display: flex; flex-direction: column; gap: 8px; padding-top: 8px; }
    .acciones { display: flex; justify-content: flex-end; gap: 8px; }
    mat-dialog-content { max-height: 70vh; overflow-y: auto; }
  `]
})
export class TurnoDialogComponent implements OnInit {
  dialogRef = inject(MatDialogRef<TurnoDialogComponent>);
  data = inject(MAT_DIALOG_DATA) as { usuarios: UsuarioOpcion[]; turno?: TurnoTrabajado };

  usuarioId: number | null = null;
  fecha = '';
  monto: number | null = null;
  observacion = '';
  liquidarAhora = false;
  fechaPago = '';

  ngOnInit(): void {
    if (this.data.turno) {
      this.usuarioId = this.data.turno.usuarioId;
      this.fecha = this.data.turno.fecha;
      this.monto = this.data.turno.monto;
      this.observacion = this.data.turno.observacion || '';
    } else {
      this.fecha = this.hoy();
      this.fechaPago = this.fecha;
    }
  }

  private hoy(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  onUsuarioChange(id: number): void {
    if (this.data.turno) return;
    if (this.monto != null && this.monto > 0) return;
    const u = this.data.usuarios.find(x => x.id === id);
    if (u && u.sueldoDiario && u.sueldoDiario > 0) {
      this.monto = u.sueldoDiario;
    }
  }

  esValido(): boolean {
    const pagoOk = !this.liquidarAhora || !!this.fechaPago;
    return this.usuarioId != null && !!this.fecha && this.monto != null && this.monto > 0 && pagoOk;
  }

  onGuardar(): void {
    if (!this.esValido()) return;
    this.dialogRef.close({
      usuarioId: this.usuarioId,
      fecha: this.fecha,
      monto: Number(this.monto),
      observacion: this.observacion?.trim() || undefined,
      liquidarAhora: this.liquidarAhora,
      fechaPago: this.liquidarAhora ? this.fechaPago : undefined
    });
  }
}

@Component({
  selector: 'app-liquidar-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule
  ],
  template: `
    <h2 mat-dialog-title>Liquidar nómina</h2>
    <mat-dialog-content>
      <p class="resumen">
        <strong>{{ data.usuarioNombre }}</strong> — {{ data.turnos.length }} día(s) seleccionado(s)
      </p>
      <ul class="dias">
        <li *ngFor="let t of data.turnos">
          <span>{{ t.fecha }}</span>
          <strong>{{ t.monto | currency:'COP':'symbol':'1.0-0' }}</strong>
        </li>
      </ul>
      <div class="total">
        <span>Total a pagar</span>
        <strong>{{ data.total | currency:'COP':'symbol':'1.0-0' }}</strong>
      </div>

      <mat-form-field appearance="outline" class="full">
        <mat-label>Fecha de pago</mat-label>
        <input matInput type="date" [(ngModel)]="fechaPago">
      </mat-form-field>

      <mat-form-field appearance="outline" class="full">
        <mat-label>Observación (opcional)</mat-label>
        <textarea matInput rows="2" [(ngModel)]="observacion" maxlength="255"></textarea>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions class="acciones">
      <button mat-button (click)="dialogRef.close()">Cancelar</button>
      <button mat-flat-button color="primary" [disabled]="!fechaPago" (click)="onConfirmar()">
        <mat-icon>task_alt</mat-icon> CONFIRMAR PAGO
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .resumen { margin: 0 0 8px 0; color: var(--subtle-text); }
    .dias { list-style: none; padding: 0; margin: 0 0 12px 0; border: 1px solid var(--border-color); border-radius: 10px; }
    .dias li { display: flex; justify-content: space-between; padding: 8px 12px; border-bottom: 1px solid var(--border-color); }
    .dias li:last-child { border-bottom: none; }
    .total { display: flex; justify-content: space-between; font-size: 1.15rem; margin-bottom: 16px; color: var(--primary-pink); }
    .full { width: 100%; }
    .acciones { display: flex; justify-content: flex-end; gap: 8px; }
    mat-dialog-content { max-height: 75vh; overflow-y: auto; }
  `]
})
export class LiquidarDialogComponent implements OnInit {
  dialogRef = inject(MatDialogRef<LiquidarDialogComponent>);
  data = inject(MAT_DIALOG_DATA) as { usuarioNombre: string; turnos: TurnoTrabajado[]; total: number };

  fechaPago = '';
  observacion = '';

  ngOnInit(): void {
    const d = new Date();
    this.fechaPago = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  onConfirmar(): void {
    if (!this.fechaPago) return;
    this.dialogRef.close({
      fechaPago: this.fechaPago,
      observacion: this.observacion?.trim() || undefined
    });
  }
}

@Component({
  selector: 'app-editar-pago-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule
  ],
  template: `
    <h2 mat-dialog-title>Editar pago</h2>
    <mat-dialog-content>
      <p class="resumen">
        <strong>{{ data.pago.nombreUsuario }}</strong> — {{ data.pago.monto | currency:'COP':'symbol':'1.0-0' }}
        ({{ data.pago.turnos?.length || 0 }} día(s))
      </p>

      <mat-form-field appearance="outline" class="full">
        <mat-label>Fecha de pago</mat-label>
        <input matInput type="date" [(ngModel)]="fechaPago">
      </mat-form-field>

      <mat-form-field appearance="outline" class="full">
        <mat-label>Observación (opcional)</mat-label>
        <textarea matInput rows="2" [(ngModel)]="observacion" maxlength="255"></textarea>
      </mat-form-field>

      <p class="nota">El monto corresponde a la suma de los días liquidados. Si cambia algún día, anula el pago y liquídalo de nuevo.</p>
    </mat-dialog-content>
    <mat-dialog-actions class="acciones">
      <button mat-button (click)="dialogRef.close()">Cancelar</button>
      <button mat-flat-button color="primary" [disabled]="!fechaPago" (click)="onGuardar()">
        <mat-icon>save</mat-icon> GUARDAR
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .resumen { margin: 0 0 12px 0; color: var(--subtle-text); }
    .full { width: 100%; }
    .nota { margin: 0; font-size: 0.82rem; color: var(--subtle-text); }
    .acciones { display: flex; justify-content: flex-end; gap: 8px; }
    mat-dialog-content { max-height: 75vh; overflow-y: auto; }
  `]
})
export class EditarPagoDialogComponent implements OnInit {
  dialogRef = inject(MatDialogRef<EditarPagoDialogComponent>);
  data = inject(MAT_DIALOG_DATA) as { pago: SueldoPagado };

  fechaPago = '';
  observacion = '';

  ngOnInit(): void {
    this.fechaPago = this.data.pago.fechaPago;
    this.observacion = this.data.pago.observacion || '';
  }

  onGuardar(): void {
    if (!this.fechaPago) return;
    this.dialogRef.close({
      fechaPago: this.fechaPago,
      observacion: this.observacion?.trim() || undefined
    });
  }
}
