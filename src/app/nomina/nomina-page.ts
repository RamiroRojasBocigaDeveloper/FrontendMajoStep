import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NominaService, SueldoPagado, TurnoTrabajado } from './nomina';
import { UsuarioService } from '../usuarios/usuario';
import { EditarPagoDialogComponent, LiquidarDialogComponent, TurnoDialogComponent, UsuarioOpcion } from './nomina-dialogs';
import { SuccessDialog } from '../shared/success-dialog';
import { ToastService } from '../shared/toast.service';

@Component({
  selector: 'app-nomina',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatFormFieldModule,
    MatSelectModule,
    MatCheckboxModule,
    MatTooltipModule
  ],
  template: `
    <mat-card class="header-card">
      <div class="header-content">
        <div class="title-group">
          <h1>Nómina</h1>
          <p>Registra los días trabajados y liquida los pagos cuando lo necesites</p>
        </div>
        <button mat-raised-button color="warn" class="add-btn" (click)="abrirRegistrar()">
          <mat-icon>add_circle</mat-icon> REGISTRAR DÍA TRABAJADO
        </button>
      </div>
    </mat-card>

    <mat-card class="luxury-card">
      <mat-card-title>Días pendientes por pagar</mat-card-title>
      <mat-card-content>
        <div class="toolbar">
          <mat-form-field appearance="outline" class="filtro">
            <mat-label>Filtrar por vendedor</mat-label>
            <mat-select [(ngModel)]="filtroUsuario">
              <mat-option [value]="null">Todos</mat-option>
              <mat-option *ngFor="let u of usuarios()" [value]="u.id">{{ u.nombre }}</mat-option>
            </mat-select>
          </mat-form-field>
          <button mat-flat-button color="primary" class="liquidar-btn"
                  [disabled]="seleccionados().size === 0" (click)="liquidarSeleccionados()">
            <mat-icon>task_alt</mat-icon>
            LIQUIDAR SELECCIONADOS ({{ seleccionados().size }}) — {{ totalSeleccionado | currency:'COP':'symbol':'1.0-0' }}
          </button>
        </div>

        <table class="tabla">
          <thead>
            <tr>
              <th class="col-check">
                <mat-checkbox
                  [checked]="todosSeleccionados()"
                  [indeterminate]="algunosSeleccionados()"
                  (change)="toggleTodos($event.checked)">
                </mat-checkbox>
              </th>
              <th>Fecha</th>
              <th>Vendedor</th>
              <th>Monto</th>
              <th>Observación</th>
              <th>Registró</th>
              <th class="col-acciones">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let t of pendientesFiltrados()">
              <td class="col-check">
                <mat-checkbox [checked]="isSelected(t.id)" (change)="toggleSeleccion(t, $event.checked)"></mat-checkbox>
              </td>
              <td>{{ t.fecha }}</td>
              <td>{{ t.nombreUsuario }}</td>
              <td class="monto">{{ t.monto | currency:'COP':'symbol':'1.0-0' }}</td>
              <td>{{ t.observacion || '-' }}</td>
              <td>{{ t.createdByNombre || '-' }}</td>
              <td class="col-acciones">
                <button mat-flat-button color="primary" class="btn-liquidar-fila" (click)="liquidarTurno(t)" matTooltip="Liquidar este día">
                  <mat-icon>task_alt</mat-icon> Liquidar
                </button>
                <button mat-icon-button (click)="abrirEditar(t)" matTooltip="Editar">
                  <mat-icon>edit</mat-icon>
                </button>
                <button mat-icon-button color="warn" (click)="eliminarTurno(t)" matTooltip="Eliminar">
                  <mat-icon>delete_outline</mat-icon>
                </button>
              </td>
            </tr>
          </tbody>
        </table>

        <p class="hint" *ngIf="pendientesFiltrados().length > 0">
          Marca uno o varios días y pulsa <strong>LIQUIDAR SELECCIONADOS</strong>, o usa el botón <strong>Liquidar</strong> de cada fila para pagar un solo día.
        </p>
        <div *ngIf="loadingPendientes" class="estado">Cargando días pendientes...</div>
        <div *ngIf="!loadingPendientes && pendientesFiltrados().length === 0" class="estado">
          No hay días pendientes por pagar.
        </div>
      </mat-card-content>
    </mat-card>

    <mat-card class="luxury-card">
      <mat-card-title>Pagos realizados</mat-card-title>
      <mat-card-content>
        <table class="tabla">
          <thead>
            <tr>
              <th>Fecha de pago</th>
              <th>Vendedor</th>
              <th>Días</th>
              <th>Total</th>
              <th>Observación</th>
              <th>Registró</th>
              <th class="col-acciones">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let p of pagos()">
              <td>{{ p.fechaPago }}</td>
              <td>{{ p.nombreUsuario }}</td>
              <td>{{ p.turnos?.length || 0 }} día(s)</td>
              <td class="monto">{{ p.monto | currency:'COP':'symbol':'1.0-0' }}</td>
              <td>{{ p.observacion || '-' }}</td>
              <td>{{ p.createdByNombre || '-' }}</td>
              <td class="col-acciones">
                <button mat-icon-button (click)="editarPago(p)" matTooltip="Editar pago">
                  <mat-icon>edit</mat-icon>
                </button>
                <button mat-icon-button color="warn" (click)="eliminarPago(p)" matTooltip="Anular pago">
                  <mat-icon>delete_outline</mat-icon>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <div *ngIf="pagos().length === 0" class="estado">Todavía no hay pagos registrados.</div>
      </mat-card-content>
    </mat-card>
  `,
  styles: [`
    .header-card, .luxury-card {
      border-radius: 20px;
      border: 1px solid var(--border-color);
      box-shadow: var(--luxury-shadow);
      margin-bottom: 20px;
    }
    .header-content { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
    .title-group h1 { margin: 0 0 4px 0; font-weight: 800; color: var(--dark-text); }
    .title-group p { margin: 0; color: var(--subtle-text); }
    .add-btn { padding: 24px 26px !important; font-weight: 800; border-radius: 12px; }
    .toolbar { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; margin: 12px 0; }
    .filtro { min-width: 240px; }
    .liquidar-btn { padding: 22px 22px !important; font-weight: 800; border-radius: 12px; }
    .tabla { width: 100%; border-collapse: collapse; }
    .tabla th { text-align: left; padding: 10px 8px; color: var(--primary-pink); font-weight: 700; border-bottom: 1px solid var(--border-color); }
    .tabla td { padding: 10px 8px; border-bottom: 1px solid rgba(0,0,0,0.06); color: var(--dark-text); }
    .monto { font-weight: 700; color: var(--primary-pink); }
    .col-check { width: 48px; }
    .col-acciones { width: 240px; text-align: right; white-space: nowrap; }
    .btn-liquidar-fila { padding: 6px 12px !important; font-weight: 700; border-radius: 8px; margin-right: 4px; }
    .hint { margin: 10px 0 0 0; font-size: 0.85rem; color: var(--subtle-text); }
    .estado { padding: 28px; text-align: center; color: var(--subtle-text); }
  `]
})
export class NominaPage implements OnInit {
  private nominaService = inject(NominaService);
  private usuarioService = inject(UsuarioService);
  private dialog = inject(MatDialog);
  private toast = inject(ToastService);

  pendientes = signal<TurnoTrabajado[]>([]);
  pagos = signal<SueldoPagado[]>([]);
  usuarios = signal<UsuarioOpcion[]>([]);
  loadingPendientes = false;
  filtroUsuario: number | null = null;
  seleccionados = signal<Set<number>>(new Set<number>());

  ngOnInit(): void {
    this.cargarUsuarios();
    this.cargarPendientes();
    this.cargarPagos();
  }

  cargarUsuarios(): void {
    this.usuarioService.obtenerTodos().subscribe({
      next: (res) => {
        const opciones = res
          .filter(u => u.activo)
          .filter(u => ['vendedor', 'administrador'].includes((u.rolNombre || '').toLowerCase()))
          .map(u => ({ id: u.id as number, nombre: u.nombre, rolNombre: u.rolNombre, sueldoDiario: u.sueldoDiario }));
        this.usuarios.set(opciones);
      }
    });
  }

  cargarPendientes(): void {
    this.loadingPendientes = true;
    this.nominaService.obtenerPendientes().subscribe({
      next: (data) => {
        this.pendientes.set(data);
        this.seleccionados.set(new Set<number>());
        this.loadingPendientes = false;
      },
      error: () => {
        this.loadingPendientes = false;
        this.toast.error('No se pudieron cargar los días pendientes.', 'Error');
      }
    });
  }

  cargarPagos(): void {
    this.nominaService.obtenerPagos().subscribe({
      next: (data) => this.pagos.set(data),
      error: () => this.toast.error('No se pudieron cargar los pagos.', 'Error')
    });
  }

  pendientesFiltrados(): TurnoTrabajado[] {
    const f = this.filtroUsuario;
    if (f == null) return this.pendientes();
    return this.pendientes().filter(t => t.usuarioId === f);
  }

  isSelected(id: number): boolean {
    return this.seleccionados().has(id);
  }

  toggleSeleccion(t: TurnoTrabajado, checked: boolean): void {
    const nuevo = new Set(this.seleccionados());
    if (checked) nuevo.add(t.id);
    else nuevo.delete(t.id);
    this.seleccionados.set(nuevo);
  }

  todosSeleccionados(): boolean {
    const lista = this.pendientesFiltrados();
    return lista.length > 0 && lista.every(t => this.seleccionados().has(t.id));
  }

  algunosSeleccionados(): boolean {
    const lista = this.pendientesFiltrados();
    const marcados = lista.filter(t => this.seleccionados().has(t.id)).length;
    return marcados > 0 && marcados < lista.length;
  }

  toggleTodos(checked: boolean): void {
    const nuevo = new Set(this.seleccionados());
    if (checked) {
      this.pendientesFiltrados().forEach(t => nuevo.add(t.id));
    } else {
      this.pendientesFiltrados().forEach(t => nuevo.delete(t.id));
    }
    this.seleccionados.set(nuevo);
  }

  get seleccionadosList(): TurnoTrabajado[] {
    return this.pendientes().filter(t => this.seleccionados().has(t.id));
  }

  get totalSeleccionado(): number {
    return this.seleccionadosList.reduce((acc, t) => acc + (t.monto || 0), 0);
  }

  private extraerError(err: any, fallback: string): string {
    if (typeof err?.error === 'string' && err.error.trim()) return err.error;
    return err?.error?.message || fallback;
  }

  abrirRegistrar(): void {
    const ref = this.dialog.open(TurnoDialogComponent, {
      width: '420px',
      data: { usuarios: this.usuarios() }
    });
    ref.afterClosed().subscribe(result => {
      if (!result) return;
      const { liquidarAhora, fechaPago, ...turnoRequest } = result;
      this.nominaService.registrarTurno(turnoRequest).subscribe({
        next: (creado) => {
          if (liquidarAhora) {
            this.nominaService.liquidar({
              usuarioId: creado.usuarioId,
              fechaPago,
              observacion: turnoRequest.observacion,
              turnoIds: [creado.id]
            }).subscribe({
              next: () => {
                this.toast.success('Día trabajado registrado y liquidado.', 'Nómina');
                this.cargarPendientes();
                this.cargarPagos();
              },
              error: (err) => {
                this.toast.error(
                  this.extraerError(err, 'Se registró el día, pero no se pudo liquidar. Quedó pendiente por pagar.'),
                  'Nómina'
                );
                this.cargarPendientes();
              }
            });
          } else {
            this.toast.success('Día trabajado registrado.', 'Nómina');
            this.cargarPendientes();
          }
        },
        error: (err) => this.toast.error(this.extraerError(err, 'No se pudo registrar el día.'), 'Error')
      });
    });
  }

  abrirEditar(turno: TurnoTrabajado): void {
    const ref = this.dialog.open(TurnoDialogComponent, {
      width: '420px',
      data: { usuarios: this.usuarios(), turno }
    });
    ref.afterClosed().subscribe(result => {
      if (!result) return;
      const { liquidarAhora, fechaPago, ...turnoRequest } = result;
      this.nominaService.actualizarTurno(turno.id, turnoRequest).subscribe({
        next: () => {
          this.toast.success('Día trabajado actualizado.', 'Nómina');
          this.cargarPendientes();
        },
        error: (err) => this.toast.error(this.extraerError(err, 'No se pudo actualizar.'), 'Error')
      });
    });
  }

  eliminarTurno(turno: TurnoTrabajado): void {
    const ref = this.dialog.open(SuccessDialog, {
      width: '420px',
      disableClose: true,
      data: {
        icon: '🗑️',
        title: 'Eliminar día trabajado',
        message: `¿Eliminar el turno de ${turno.nombreUsuario} del ${turno.fecha}?`,
        btnText: 'Eliminar',
        btnIcon: 'delete',
        showCancel: true
      }
    });
    ref.afterClosed().subscribe(confirm => {
      if (!confirm) return;
      this.nominaService.eliminarTurno(turno.id).subscribe({
        next: () => {
          this.toast.success('Día trabajado eliminado.', 'Nómina');
          this.cargarPendientes();
        },
        error: (err) => this.toast.error(this.extraerError(err, 'No se pudo eliminar.'), 'Error')
      });
    });
  }

  liquidarTurno(turno: TurnoTrabajado): void {
    this.abrirLiquidar([turno]);
  }

  liquidarSeleccionados(): void {
    const lista = this.seleccionadosList;
    if (lista.length === 0) {
      this.toast.warning('Selecciona al menos un día para liquidar.', 'Nómina');
      return;
    }
    this.abrirLiquidar(lista);
  }

  private abrirLiquidar(lista: TurnoTrabajado[]): void {
    const usuarioId = lista[0].usuarioId;
    if (lista.some(t => t.usuarioId !== usuarioId)) {
      this.toast.warning('Selecciona días de un solo vendedor para liquidar.', 'Nómina');
      return;
    }

    const ref = this.dialog.open(LiquidarDialogComponent, {
      width: '440px',
      data: {
        usuarioNombre: lista[0].nombreUsuario,
        turnos: lista,
        total: lista.reduce((acc, t) => acc + (t.monto || 0), 0)
      }
    });
    ref.afterClosed().subscribe(result => {
      if (!result) return;
      this.nominaService.liquidar({
        usuarioId,
        fechaPago: result.fechaPago,
        observacion: result.observacion,
        turnoIds: lista.map(t => t.id)
      }).subscribe({
        next: () => {
          this.toast.success('Nómina liquidada correctamente.', 'Pago registrado');
          this.cargarPendientes();
          this.cargarPagos();
        },
        error: (err) => this.toast.error(this.extraerError(err, 'No se pudo liquidar.'), 'Error')
      });
    });
  }

  editarPago(pago: SueldoPagado): void {
    const ref = this.dialog.open(EditarPagoDialogComponent, {
      width: '440px',
      data: { pago }
    });
    ref.afterClosed().subscribe(result => {
      if (!result) return;
      this.nominaService.actualizarPago(pago.id, result).subscribe({
        next: () => {
          this.toast.success('Pago actualizado.', 'Nómina');
          this.cargarPagos();
        },
        error: (err) => this.toast.error(this.extraerError(err, 'No se pudo actualizar el pago.'), 'Error')
      });
    });
  }

  eliminarPago(pago: SueldoPagado): void {
    const ref = this.dialog.open(SuccessDialog, {
      width: '420px',
      disableClose: true,
      data: {
        icon: '🗑️',
        title: 'Anular pago',
        message: `Se anulará el pago de ${pago.nombreUsuario} (${pago.fechaPago}) y sus días volverán a quedar pendientes.`,
        btnText: 'Anular pago',
        btnIcon: 'delete',
        showCancel: true
      }
    });
    ref.afterClosed().subscribe(confirm => {
      if (!confirm) return;
      this.nominaService.eliminarPago(pago.id).subscribe({
        next: () => {
          this.toast.success('Pago anulado. Los días vuelven a estar pendientes.', 'Nómina');
          this.cargarPendientes();
          this.cargarPagos();
        },
        error: (err) => this.toast.error(this.extraerError(err, 'No se pudo anular el pago.'), 'Error')
      });
    });
  }
}
