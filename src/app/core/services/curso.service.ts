import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';

import { API_CONFIG, apiUrl } from '../api/api.config';
import { Curso } from '../models/curso.model';

const STORAGE_KEY = 'bizsim.cursos';

interface CursoApiResponse {
  id: number;
  nombre: string;
  fechaCreacion?: string;
  cantidadEstudiantes?: number;
  cantidadSimulaciones?: number;
}

@Injectable({ providedIn: 'root' })
export class CursoService {
  private readonly http = inject(HttpClient);
  private readonly cursosSignal = signal<Curso[]>(API_CONFIG.demoMode ? this.leerCursos() : []);

  readonly cursos = this.cursosSignal.asReadonly();

  cargar(): Observable<Curso[]> {
    if (API_CONFIG.demoMode) {
      const lista = this.leerCursos();
      this.cursosSignal.set(lista);
      return of(lista);
    }
    return this.http.get<CursoApiResponse[]>(apiUrl(API_CONFIG.endpoints.cursosDocente)).pipe(
      map((lista) => lista.map((c) => this.normalizar(c))),
      tap((lista) => this.cursosSignal.set(lista)),
      catchError(() => of(this.cursosSignal())),
    );
  }

  crearCurso(nombre: string, docenteId = 'doc-demo'): Curso {
    const limpio = nombre.trim();
    if (API_CONFIG.demoMode) {
      const curso: Curso = {
        id: `curso-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        nombre: limpio,
        docenteId,
        creadoEn: new Date().toISOString(),
      };
      const cursos = [...this.cursosSignal(), curso];
      this.cursosSignal.set(cursos);
      this.guardarCursos(cursos);
      return curso;
    }

    const temporal: Curso = { id: `tmp-${Date.now()}`, nombre: limpio, docenteId };
    this.http
      .post<CursoApiResponse>(apiUrl(API_CONFIG.endpoints.cursosDocente), { nombre: limpio })
      .pipe(map((c) => this.normalizar(c)))
      .subscribe({
        next: (creado) => {
          this.cursosSignal.update((lista) => [creado, ...lista.filter((x) => x.id !== temporal.id)]);
        },
      });
    return temporal;
  }

  crearCursoAsync(nombre: string): Observable<Curso> {
    const limpio = nombre.trim();
    if (API_CONFIG.demoMode) {
      return of(this.crearCurso(limpio));
    }
    return this.http
      .post<CursoApiResponse>(apiUrl(API_CONFIG.endpoints.cursosDocente), { nombre: limpio })
      .pipe(
        map((c) => this.normalizar(c)),
        tap((creado) => this.cursosSignal.update((lista) => [creado, ...lista])),
      );
  }

  eliminarCurso(cursoId: string): void {
    this.eliminarCursoAsync(cursoId).subscribe();
  }

  eliminarCursoAsync(cursoId: string): Observable<void> {
    if (API_CONFIG.demoMode) {
      const cursos = this.cursosSignal().filter((curso) => curso.id !== cursoId);
      this.cursosSignal.set(cursos);
      this.guardarCursos(cursos);
      return of(undefined);
    }
    return this.http.delete<void>(`${apiUrl(API_CONFIG.endpoints.cursosDocente)}/${cursoId}`).pipe(
      tap(() => {
        this.cursosSignal.update((lista) => lista.filter((c) => c.id !== cursoId));
      }),
    );
  }

  modificarNombre(cursoId: string, nombre: string): void {
    const limpio = nombre.trim();
    if (API_CONFIG.demoMode) {
      const cursos = this.cursosSignal().map((curso) =>
        curso.id === cursoId ? { ...curso, nombre: limpio } : curso,
      );
      this.cursosSignal.set(cursos);
      this.guardarCursos(cursos);
      return;
    }
    this.http
      .put<CursoApiResponse>(`${apiUrl(API_CONFIG.endpoints.cursosDocente)}/${cursoId}`, { nombre: limpio })
      .pipe(map((c) => this.normalizar(c)))
      .subscribe({
        next: (actualizado) => {
          this.cursosSignal.update((lista) =>
            lista.map((c) => (c.id === cursoId ? actualizado : c)),
          );
        },
      });
  }

  private normalizar(c: CursoApiResponse): Curso {
    return {
      id: String(c.id),
      nombre: c.nombre,
      creadoEn: c.fechaCreacion,
      cantidadEstudiantes: c.cantidadEstudiantes,
      cantidadSimulaciones: c.cantidadSimulaciones,
    };
  }

  private leerCursos(): Curso[] {
    if (typeof localStorage === 'undefined') {
      return [];
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Curso[]) : [];
    } catch {
      return [];
    }
  }

  private guardarCursos(cursos: Curso[]): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cursos));
  }
}
