import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ConfiguracionInventario {
  fechaCorte: string | null;
  cargaInicialCerrada: boolean;
  actualizadoPor?: string | null;
  actualizadoEn?: string | null;
}

@Injectable({ providedIn: 'root' })
export class ConfiguracionInventarioService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/configuracion-inventario`;

  obtener(): Observable<ConfiguracionInventario> {
    return this.http.get<ConfiguracionInventario>(this.apiUrl);
  }

  cerrarCargaInicial(fechaCorte?: string): Observable<ConfiguracionInventario> {
    const fecha = fechaCorte || this.fechaHoyLocal();
    return this.http.post<ConfiguracionInventario>(`${this.apiUrl}/cerrar-carga-inicial`, { fechaCorte: fecha });
  }

  private fechaHoyLocal(): string {
    const d = new Date();
    const yr = d.getFullYear();
    const mo = String(d.getMonth() + 1).padStart(2, '0');
    const da = String(d.getDate()).padStart(2, '0');
    return `${yr}-${mo}-${da}`;
  }

  reabrirCargaInicial(): Observable<ConfiguracionInventario> {
    return this.http.post<ConfiguracionInventario>(`${this.apiUrl}/reabrir-carga-inicial`, {});
  }
}
