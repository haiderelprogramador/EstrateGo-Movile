import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';

import { Curso } from '../../../core/models/curso.model';
import { CursoService } from '../../../core/services/curso.service';
import { Alerta } from '../../../shared/components/alerta/alerta';
import { ESTADOS_SIMULACION } from '../empresas/empresas';
import { EstudianteCargado } from '../gestion-estudiantes/models/estudiante.model';
import { EstudianteService } from '../gestion-estudiantes/services/estudiante.service';
import { Simulacion, SimulacionRequest } from '../simulaciones/models/simulacion.model';
import { SimulacionService } from '../simulaciones/services/simulacion.service';

type TabCurso = 'simulaciones' | 'estudiantes';
type ErrorHttp = { message?: string; error?: { message?: string } };

function mensaje(err: ErrorHttp, porDefecto: string): string {
  return err?.error?.message ?? err?.message ?? porDefecto;
}

@Component({
  selector: 'app-curso-detalle',
  imports: [RouterLink, Alerta],
  templateUrl: './curso-detalle.html',
  styleUrl: './curso-detalle.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CursoDetalle {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cursoService = inject(CursoService);
  private readonly simulacionService = inject(SimulacionService);
  private readonly estudianteService = inject(EstudianteService);

  readonly estadosSimulacion = ESTADOS_SIMULACION;

  readonly id = toSignal(
    this.route.paramMap.pipe(
      map((p) => {
        const n = Number(p.get('id'));
        return Number.isInteger(n) && n > 0 ? n : null;
      }),
    ),
    { initialValue: null },
  );

  readonly curso = computed<Curso | null>(() => {
    const id = this.id();
    if (id === null) return null;
    return this.cursoService.cursos().find((c) => Number(c.id) === id) ?? null;
  });

  readonly tab = signal<TabCurso>('simulaciones');
  readonly confirmandoEliminar = signal(false);
  readonly eliminandoCurso = signal(false);
  readonly errorCurso = signal<string | null>(null);

  readonly simulaciones = signal<Simulacion[]>([]);
  readonly cargandoSims = signal(true);
  readonly errorSims = signal<string | null>(null);

  readonly creandoSim = signal(false);
  readonly guardandoSim = signal(false);
  readonly errorCrearSim = signal<string | null>(null);
  readonly simNombre = signal('');
  readonly simInicio = signal('');
  readonly simFin = signal('');
  readonly duracionSim = signal<number | 'custom'>(30);
  readonly duracionesSim: readonly { valor: number | 'custom'; etiqueta: string }[] = [
    { valor: 15, etiqueta: '15 min' },
    { valor: 30, etiqueta: '30 min' },
    { valor: 60, etiqueta: '1 hora' },
    { valor: 90, etiqueta: '1h 30m' },
    { valor: 'custom', etiqueta: 'Personalizada' },
  ];

  readonly estudiantes = signal<EstudianteCargado[]>([]);
  readonly cargandoEst = signal(true);
  readonly errorEst = signal<string | null>(null);
  readonly filtroEst = signal('');
  readonly subiendoExcel = signal(false);
  readonly mensajeExcel = signal<string | null>(null);

  readonly agregandoManual = signal(false);
  readonly guardandoManual = signal(false);
  readonly errorManual = signal<string | null>(null);
  readonly estNombre = signal('');
  readonly estCorreo = signal('');
  readonly estId = signal('');
  readonly estEdad = signal('');
  readonly estGenero = signal('');

  readonly estudiantesFiltrados = computed(() => {
    const q = this.filtroEst().trim().toLowerCase();
    const lista = this.estudiantes();
    if (!q) return lista;
    return lista.filter((e) =>
      [e.nombre, e.correo, e.numeroIdentificacion].some((v) => String(v ?? '').toLowerCase().includes(q)),
    );
  });

  constructor() {
    this.cursoService.cargar().subscribe();
    effect(() => {
      const cursoId = this.id();
      untracked(() => {
        this.cargarSimulaciones(cursoId);
        this.cargarEstudiantes(cursoId);
      });
    });
  }

  irA(tab: TabCurso): void {
    this.tab.set(tab);
  }

  eliminarCurso(): void {
    const cursoId = this.id();
    if (cursoId === null || this.eliminandoCurso()) return;
    this.eliminandoCurso.set(true);
    this.errorCurso.set(null);
    this.cursoService.eliminarCursoAsync(String(cursoId)).subscribe({
      next: () => {
        this.eliminandoCurso.set(false);
        void this.router.navigate(['/docente/panel']);
      },
      error: (err: ErrorHttp) => {
        this.eliminandoCurso.set(false);
        this.confirmandoEliminar.set(false);
        this.errorCurso.set(mensaje(err, 'No se pudo eliminar el curso.'));
      },
    });
  }

  abrirNuevaSim(): void {
    this.simNombre.set('');
    this.simInicio.set('');
    this.simFin.set('');
    this.duracionSim.set(30);
    this.errorCrearSim.set(null);
    this.creandoSim.set(true);
  }

  crearSimulacion(): void {
    const cursoId = this.id();
    if (cursoId === null || this.guardandoSim()) return;

    const nombre = this.simNombre().trim();
    if (!nombre) {
      this.errorCrearSim.set('Ingresa un nombre para la simulación.');
      return;
    }

    let fechaInicioIso: string;
    let fechaFinIso: string | undefined;

    const duracion = this.duracionSim();
    if (duracion === 'custom') {
      const inicio = this.simInicio();
      const fin = this.simFin();
      if (!inicio) {
        this.errorCrearSim.set('Ingresa la fecha de inicio.');
        return;
      }
      if (new Date(inicio).getTime() < Date.now()) {
        this.errorCrearSim.set('La fecha de inicio no puede ser pasada.');
        return;
      }
      if (fin && new Date(fin) < new Date(inicio)) {
        this.errorCrearSim.set('La fecha de fin no puede ser anterior a la de inicio.');
        return;
      }
      fechaInicioIso = new Date(inicio).toISOString();
      fechaFinIso = fin ? new Date(fin).toISOString() : undefined;
    } else {
      const inicioDate = new Date(Date.now() + 60_000);
      const finDate = new Date(inicioDate.getTime() + duracion * 60_000);
      fechaInicioIso = inicioDate.toISOString();
      fechaFinIso = finDate.toISOString();
    }

    const req: SimulacionRequest = {
      nombre,
      fechaInicio: fechaInicioIso,
      ...(fechaFinIso ? { fechaFin: fechaFinIso } : {}),
      idCurso: cursoId,
    };

    this.errorCrearSim.set(null);
    this.guardandoSim.set(true);
    this.simulacionService.crear(req).subscribe({
      next: (creada) =>
        this.simulacionService.programar(creada.id).subscribe({
          next: (programada) => this.alCrearSim(programada),
          error: () => this.alCrearSim(creada),
        }),
      error: (err: ErrorHttp) => {
        this.guardandoSim.set(false);
        this.errorCrearSim.set(mensaje(err, 'No se pudo crear la simulación.'));
      },
    });
  }

  abrirAgregarManual(): void {
    this.estNombre.set('');
    this.estCorreo.set('');
    this.estId.set('');
    this.estEdad.set('');
    this.estGenero.set('');
    this.errorManual.set(null);
    this.mensajeExcel.set(null);
    this.agregandoManual.set(true);
  }

  guardarEstudianteManual(): void {
    const cursoId = this.id();
    if (cursoId === null || this.guardandoManual()) return;

    const nombre = this.estNombre().trim();
    const correo = this.estCorreo().trim().toLowerCase();
    const numeroIdentificacion = this.estId().trim();
    const edadRaw = this.estEdad().trim();
    const genero = this.estGenero().trim();

    if (!nombre || !correo || !numeroIdentificacion) {
      this.errorManual.set('Nombre, correo y número de identificación son obligatorios.');
      return;
    }

    const edadNum = edadRaw ? Number(edadRaw) : null;
    if (edadRaw && (!Number.isInteger(edadNum) || (edadNum as number) < 1 || (edadNum as number) > 120)) {
      this.errorManual.set('La edad debe ser un número entre 1 y 120.');
      return;
    }

    this.errorManual.set(null);
    this.guardandoManual.set(true);
    this.estudianteService
      .crearManualApi({
        nombre,
        correo,
        numeroIdentificacion,
        ...(edadNum !== null ? { edad: edadNum } : {}),
        ...(genero ? { genero } : {}),
        idCurso: cursoId,
      })
      .subscribe({
        next: (creado) => {
          this.guardandoManual.set(false);
          this.agregandoManual.set(false);
          this.mensajeExcel.set(`Se agregó a ${creado.nombre} al curso.`);
          this.cargarEstudiantes(cursoId);
          this.cursoService.cargar().subscribe();
        },
        error: (err: ErrorHttp) => {
          this.guardandoManual.set(false);
          this.errorManual.set(mensaje(err, 'No se pudo agregar el estudiante.'));
        },
      });
  }

  subirExcel(ev: Event): void {
    const cursoId = this.id();
    const input = ev.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo || cursoId === null || this.subiendoExcel()) return;

    this.subiendoExcel.set(true);
    this.errorEst.set(null);
    this.mensajeExcel.set(null);

    this.estudianteService.cargaMasiva({ cursoId: String(cursoId), estudiantes: [] }, archivo).subscribe({
      next: (res) => {
        this.subiendoExcel.set(false);
        const total = res.creados.length;
        const errs = res.errores.length;
        this.mensajeExcel.set(
          errs > 0
            ? `Se cargaron ${total} estudiante(s) con ${errs} observación(es).`
            : `Se cargaron ${total} estudiante(s) en este curso.`,
        );
        this.cargarEstudiantes(cursoId);
        this.cursoService.cargar().subscribe();
      },
      error: (err: ErrorHttp) => {
        this.subiendoExcel.set(false);
        this.errorEst.set(mensaje(err, 'No se pudo procesar el archivo Excel.'));
      },
    });
  }

  inicial(nombre: string): string {
    return (nombre ?? '').trim().charAt(0).toUpperCase() || '?';
  }

  formatearFechaCorta(iso: string | null | undefined): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  private cargarSimulaciones(cursoId: number | null): void {
    this.errorSims.set(null);
    if (cursoId === null) {
      this.simulaciones.set([]);
      this.cargandoSims.set(false);
      return;
    }
    this.cargandoSims.set(true);
    this.simulacionService.listar(cursoId).subscribe({
      next: (lista) => {
        this.simulaciones.set(lista);
        this.cargandoSims.set(false);
      },
      error: (err: ErrorHttp) => {
        this.cargandoSims.set(false);
        this.errorSims.set(mensaje(err, 'No se pudieron cargar las simulaciones del curso.'));
      },
    });
  }

  private cargarEstudiantes(cursoId: number | null): void {
    this.errorEst.set(null);
    if (cursoId === null) {
      this.estudiantes.set([]);
      this.cargandoEst.set(false);
      return;
    }
    this.cargandoEst.set(true);
    this.estudianteService.listar(String(cursoId)).subscribe({
      next: (lista) => {
        this.estudiantes.set(lista);
        this.cargandoEst.set(false);
      },
      error: (err: ErrorHttp) => {
        this.cargandoEst.set(false);
        this.errorEst.set(mensaje(err, 'No se pudieron cargar los estudiantes del curso.'));
      },
    });
  }

  private alCrearSim(sim: Simulacion): void {
    this.guardandoSim.set(false);
    this.creandoSim.set(false);
    this.simulaciones.update((lista) => [sim, ...lista.filter((s) => s.id !== sim.id)]);
    this.cursoService.cargar().subscribe();
    void this.router.navigate(['/docente/simulaciones', sim.id]);
  }
}
