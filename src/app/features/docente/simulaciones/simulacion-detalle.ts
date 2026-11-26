import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { map } from 'rxjs';

import { Alerta } from '../../../shared/components/alerta/alerta';
import { Clasificacion } from '../../clasificacion/clasificacion';
import { CasoApi } from '../../simulacion/models/caso-api.model';
import { Casos } from '../casos/casos';
import { CasoApiService } from '../casos/services/caso-api.service';
import { ESTADOS_SIMULACION, Empresas } from '../empresas/empresas';
import { EstadoSimulacion, Simulacion } from './models/simulacion.model';
import { SimulacionService } from './services/simulacion.service';

type TabSimulacion = 'control' | 'empresas' | 'casos' | 'ranking';
type ProblemaApi = { campo?: string; mensaje?: string };
type ErrorHttp = {
  message?: string;
  error?: { message?: string; errores?: ProblemaApi[]; problemas?: ProblemaApi[] };
};

function mensaje(err: ErrorHttp, porDefecto: string): string {
  const base = err?.error?.message ?? err?.message ?? porDefecto;
  const lista = err?.error?.errores ?? err?.error?.problemas;
  const problemas = lista
    ?.map((p) => p.mensaje?.trim())
    .filter((m): m is string => Boolean(m));
  return problemas && problemas.length > 0 ? `${base}: ${problemas.join(' · ')}` : base;
}

@Component({
  selector: 'app-simulacion-detalle',
  imports: [RouterLink, Alerta, Empresas, Casos, Clasificacion],
  templateUrl: './simulacion-detalle.html',
  styleUrl: './simulacion-detalle.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SimulacionDetalle {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly simulacionService = inject(SimulacionService);
  private readonly casoApi = inject(CasoApiService);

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

  readonly tab = signal<TabSimulacion>('empresas');
  readonly simulacion = signal<Simulacion | null>(null);
  readonly casosSimulacion = signal<CasoApi[]>([]);
  readonly cargando = signal(true);
  readonly ocupado = signal(false);
  readonly error = signal<string | null>(null);
  readonly confirmandoEliminar = signal(false);

  readonly siguienteCaso = computed<CasoApi | null>(() => {
    const lista = [...this.casosSimulacion()].sort((a, b) => a.id - b.id);
    if (lista.length < 2) return null;
    const idxActivo = lista.findIndex((c) => c.estado === 'activo');
    if (idxActivo === -1) return lista[0];
    return lista.slice(idxActivo + 1).find((c) => c.estado !== 'activo') ?? null;
  });

  readonly descripcionEstado = computed(() => {
    const estado = this.simulacion()?.estado;
    const textos: Record<EstadoSimulacion, string> = {
      BORRADOR: 'En borrador. Puedes armar empresas, crear casos y luego programarla.',
      PROGRAMADA: 'Programada. Todavía puedes ajustar empresas y casos antes de iniciarla.',
      EN_CURSO: 'En curso. Los equipos pueden ver el caso activo y enviar sus decisiones.',
      FINALIZADA: 'Finalizada. Los resultados y el ranking definitivo están disponibles.',
    };
    return estado ? textos[estado] : '';
  });

  constructor() {
    effect(() => {
      const simId = this.id();
      untracked(() => this.cargar(simId));
    });
  }

  irA(tab: TabSimulacion): void {
    this.tab.set(tab);
    const id = this.simulacion()?.id;
    if (id) this.cargarCasosSimulacion(id);
  }

  formatearFecha(iso: string | null | undefined): string {
    if (!iso) {
      return 'Sin definir';
    }
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) {
      return iso;
    }
    return d.toLocaleString('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  empezar(): void {
    const s = this.simulacion();
    if (!s || this.ocupado()) return;
    if (s.estado === 'BORRADOR') {
      this.ejecutarTransicion(
        () => this.simulacionService.programar(s.id).pipe(switchMap(() => this.simulacionService.iniciar(s.id))),
        'No se pudo empezar la simulación.',
      );
      return;
    }
    if (s.estado === 'PROGRAMADA') {
      this.iniciar();
    }
  }

  programar(): void {
    const s = this.simulacion();
    if (!s || this.ocupado()) return;
    this.ejecutarTransicion(() => this.simulacionService.programar(s.id), 'No se pudo programar la simulación.');
  }

  iniciar(): void {
    const s = this.simulacion();
    if (!s || this.ocupado()) return;
    this.ejecutarTransicion(() => this.simulacionService.iniciar(s.id), 'No se pudo iniciar la simulación.');
  }

  avanzarSiguienteCaso(): void {
    const sig = this.siguienteCaso();
    const simId = this.simulacion()?.id;
    if (!sig || !simId || this.ocupado()) return;
    this.ocupado.set(true);
    this.error.set(null);
    this.casoApi.activar(sig.id).subscribe({
      next: () => {
        this.ocupado.set(false);
        this.cargarCasosSimulacion(simId);
      },
      error: (err: ErrorHttp) => {
        this.ocupado.set(false);
        this.error.set(mensaje(err, 'No se pudo activar el siguiente caso.'));
      },
    });
  }

  finalizar(): void {
    const s = this.simulacion();
    if (!s || this.ocupado()) return;
    this.ejecutarTransicion(() => this.simulacionService.finalizar(s.id), 'No se pudo finalizar la simulación.');
  }

  eliminar(): void {
    const s = this.simulacion();
    if (!s || this.ocupado()) return;
    this.ocupado.set(true);
    this.error.set(null);
    this.simulacionService.eliminar(s.id).subscribe({
      next: () => {
        this.ocupado.set(false);
        void this.router.navigate(['/docente/panel']);
      },
      error: (err: ErrorHttp) => {
        this.ocupado.set(false);
        this.confirmandoEliminar.set(false);
        this.error.set(mensaje(err, 'No se pudo eliminar la simulación.'));
      },
    });
  }

  private cargar(id: number | null): void {
    this.error.set(null);
    this.confirmandoEliminar.set(false);
    if (id === null) {
      this.simulacion.set(null);
      this.cargando.set(false);
      this.error.set('Simulación no válida.');
      return;
    }
    this.cargando.set(true);
    this.simulacionService.obtener(id).subscribe({
      next: (sim) => {
        this.simulacion.set(sim);
        this.cargando.set(false);
        this.cargarCasosSimulacion(sim.id);
      },
      error: (err: ErrorHttp) => {
        this.simulacion.set(null);
        this.cargando.set(false);
        this.error.set(mensaje(err, 'No se pudo cargar la simulación.'));
      },
    });
  }

  private cargarCasosSimulacion(idSimulacion: number): void {
    this.casoApi.listar().subscribe({
      next: (lista) => this.casosSimulacion.set(lista.filter((c) => c.idSimulacion === idSimulacion)),
      error: () => {},
    });
  }

  private ejecutarTransicion(
    llamada: () => ReturnType<SimulacionService['programar']>,
    errorPorDefecto: string,
  ): void {
    this.ocupado.set(true);
    this.error.set(null);
    llamada().subscribe({
      next: (actualizada) => {
        this.simulacion.set(actualizada);
        this.ocupado.set(false);
        this.cargarCasosSimulacion(actualizada.id);
      },
      error: (err: ErrorHttp) => {
        this.ocupado.set(false);
        this.error.set(mensaje(err, errorPorDefecto));
      },
    });
  }
}
