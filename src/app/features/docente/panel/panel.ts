import { ChangeDetectionStrategy, Component, effect, inject, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { Curso } from '../../../core/models/curso.model';
import { CursoService } from '../../../core/services/curso.service';
import { RefrescoService } from '../../../core/services/refresco.service';
import { Alerta } from '../../../shared/components/alerta/alerta';

type ErrorHttp = { status?: number; message?: string; error?: { message?: string } };

export type PortadaId = 'estrategia' | 'finanzas' | 'mercado' | 'operaciones' | 'liderazgo' | 'gerencia';

export interface PortadaCurso {
  id: PortadaId;
  etiqueta: string;
}

export const PORTADAS_CURSO: readonly PortadaCurso[] = [
  { id: 'estrategia', etiqueta: 'Estrategia' },
  { id: 'finanzas', etiqueta: 'Finanzas' },
  { id: 'mercado', etiqueta: 'Mercado' },
  { id: 'operaciones', etiqueta: 'Operaciones' },
  { id: 'liderazgo', etiqueta: 'Liderazgo' },
  { id: 'gerencia', etiqueta: 'Gerencia' },
];

const STORAGE_PORTADAS = 'estratego.curso.portadas';

function mensaje(err: ErrorHttp, porDefecto: string): string {
  return err?.error?.message ?? err?.message ?? porDefecto;
}

function leerPortadas(): Record<string, PortadaId> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_PORTADAS);
    return raw ? (JSON.parse(raw) as Record<string, PortadaId>) : {};
  } catch {
    return {};
  }
}

@Component({
  selector: 'app-panel',
  imports: [RouterLink, Alerta],
  templateUrl: './panel.html',
  styleUrl: './panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Panel {
  private readonly cursoService = inject(CursoService);
  private readonly router = inject(Router);
  private readonly refresco = inject(RefrescoService);

  readonly portadas = PORTADAS_CURSO;
  readonly cursos = this.cursoService.cursos;

  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);

  readonly creando = signal(false);
  readonly guardando = signal(false);
  readonly errorCrear = signal<string | null>(null);
  readonly nombreCurso = signal('');
  readonly portadaNueva = signal<PortadaId>('estrategia');

  readonly menuAbiertoId = signal<string | null>(null);
  readonly editandoPortadaId = signal<string | null>(null);
  readonly portadasGuardadas = signal<Record<string, PortadaId>>(leerPortadas());

  constructor() {
    this.cargar();
    effect(() => {
      const tick = this.refresco.tick();
      if (tick > 0) {
        untracked(() => this.cargar());
      }
    });
  }

  portadaDe(curso: Curso, index: number): PortadaId {
    const guardada = this.portadasGuardadas()[curso.id];
    if (guardada) return guardada;
    const idNum = Number(curso.id);
    const idx =
      Number.isInteger(idNum) && idNum > 0
        ? idNum % PORTADAS_CURSO.length
        : index % PORTADAS_CURSO.length;
    return PORTADAS_CURSO[idx].id;
  }

  seleccionarPortadaCurso(cursoId: string, portada: PortadaId): void {
    this.portadasGuardadas.update((mapa) => {
      const siguiente = { ...mapa, [cursoId]: portada };
      try {
        localStorage.setItem(STORAGE_PORTADAS, JSON.stringify(siguiente));
      } catch {
      }
      return siguiente;
    });
    this.editandoPortadaId.set(null);
  }

  alternarMenu(ev: Event, cursoId: string): void {
    ev.preventDefault();
    ev.stopPropagation();
    this.menuAbiertoId.update((actual) => (actual === cursoId ? null : cursoId));
  }

  abrirSelectorPortada(ev: Event, cursoId: string): void {
    ev.preventDefault();
    ev.stopPropagation();
    this.menuAbiertoId.set(null);
    this.editandoPortadaId.update((actual) => (actual === cursoId ? null : cursoId));
  }

  renombrarCurso(ev: Event, curso: Curso): void {
    ev.preventDefault();
    ev.stopPropagation();
    this.menuAbiertoId.set(null);
    const nuevo = window.prompt('Nuevo nombre del curso:', curso.nombre)?.trim();
    if (!nuevo || nuevo === curso.nombre) return;
    this.cursoService.modificarNombre(curso.id, nuevo);
  }

  eliminarCurso(ev: Event, curso: Curso): void {
    ev.preventDefault();
    ev.stopPropagation();
    this.menuAbiertoId.set(null);
    if (!window.confirm(`¿Eliminar el curso "${curso.nombre}"? Sus simulaciones quedarán sin curso asignado.`)) {
      return;
    }
    this.cursoService.eliminarCursoAsync(curso.id).subscribe({
      error: (err: ErrorHttp) => this.error.set(mensaje(err, 'No se pudo eliminar el curso.')),
    });
  }

  abrirFormulario(): void {
    this.menuAbiertoId.set(null);
    this.editandoPortadaId.set(null);
    this.nombreCurso.set('');
    this.portadaNueva.set(PORTADAS_CURSO[this.cursos().length % PORTADAS_CURSO.length].id);
    this.errorCrear.set(null);
    this.creando.set(true);
  }

  crearCurso(): void {
    if (this.guardando()) return;
    const nombre = this.nombreCurso().trim();
    if (!nombre) {
      this.errorCrear.set('Escribe un nombre para el curso.');
      return;
    }

    const portadaElegida = this.portadaNueva();
    this.errorCrear.set(null);
    this.guardando.set(true);
    this.cursoService.crearCursoAsync(nombre).subscribe({
      next: (creado) => {
        this.seleccionarPortadaCurso(creado.id, portadaElegida);
        this.guardando.set(false);
        this.creando.set(false);
        void this.router.navigate(['/docente/cursos', creado.id]);
      },
      error: (err: ErrorHttp) => {
        this.guardando.set(false);
        this.errorCrear.set(
          err?.status === 404
            ? 'El backend en Render todavía está terminando de desplegar /api/docente/cursos.'
            : mensaje(err, 'No se pudo crear el curso.'),
        );
      },
    });
  }

  private cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.cursoService.cargar().subscribe({
      next: () => this.cargando.set(false),
      error: (err: ErrorHttp) => {
        this.cargando.set(false);
        this.error.set(mensaje(err, 'No se pudieron cargar los cursos.'));
      },
    });
  }
}
