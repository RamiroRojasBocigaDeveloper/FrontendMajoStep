import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type EstadoTurno = 'PENDIENTE' | 'PAGADO';

export interface TurnoTrabajado {
  id: number;
  usuarioId: number;
  nombreUsuario: string;
  fecha: string;
  monto: number;
  estado: EstadoTurno;
  observacion?: string;
  sueldoPagadoId?: number;
  createdByNombre?: string;
  createdAt?: string;
}

export interface TurnoTrabajadoRequest {
  usuarioId: number;
  fecha: string;
  monto: number;
  observacion?: string;
}

export interface SueldoPagado {
  id: number;
  usuarioId: number;
  nombreUsuario: string;
  monto: number;
  fechaPago: string;
  observacion?: string;
  createdByNombre?: string;
  createdAt?: string;
  turnos: TurnoTrabajado[];
}

export interface LiquidacionNominaRequest {
  usuarioId: number;
  fechaPago?: string;
  observacion?: string;
  turnoIds: number[];
}

export interface EditarPagoNominaRequest {
  fechaPago: string;
  observacion?: string;
}

@Injectable({
  providedIn: 'root'
})
export class NominaService {
  private http = inject(HttpClient);
  private turnosUrl = `${environment.apiUrl}/turnos-trabajados`;
  private pagosUrl = `${environment.apiUrl}/sueldos-pagados`;

  obtenerTurnos(): Observable<TurnoTrabajado[]> {
    return this.http.get<TurnoTrabajado[]>(this.turnosUrl);
  }

  obtenerPendientes(): Observable<TurnoTrabajado[]> {
    return this.http.get<TurnoTrabajado[]>(`${this.turnosUrl}/pendientes`);
  }

  obtenerTurnosPorUsuario(usuarioId: number, estado?: EstadoTurno): Observable<TurnoTrabajado[]> {
    const params: any = {};
    if (estado) params.estado = estado;
    return this.http.get<TurnoTrabajado[]>(`${this.turnosUrl}/usuario/${usuarioId}`, { params });
  }

  registrarTurno(request: TurnoTrabajadoRequest): Observable<TurnoTrabajado> {
    return this.http.post<TurnoTrabajado>(this.turnosUrl, request);
  }

  actualizarTurno(id: number, request: TurnoTrabajadoRequest): Observable<TurnoTrabajado> {
    return this.http.put<TurnoTrabajado>(`${this.turnosUrl}/${id}`, request);
  }

  eliminarTurno(id: number): Observable<void> {
    return this.http.delete<void>(`${this.turnosUrl}/${id}`);
  }

  obtenerPagos(): Observable<SueldoPagado[]> {
    return this.http.get<SueldoPagado[]>(this.pagosUrl);
  }

  liquidar(request: LiquidacionNominaRequest): Observable<SueldoPagado> {
    return this.http.post<SueldoPagado>(`${this.pagosUrl}/liquidar`, request);
  }

  actualizarPago(id: number, request: EditarPagoNominaRequest): Observable<SueldoPagado> {
    return this.http.put<SueldoPagado>(`${this.pagosUrl}/${id}`, request);
  }

  eliminarPago(id: number): Observable<void> {
    return this.http.delete<void>(`${this.pagosUrl}/${id}`);
  }
}
