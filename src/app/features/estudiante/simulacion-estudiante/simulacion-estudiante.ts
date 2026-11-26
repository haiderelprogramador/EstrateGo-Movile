import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription, interval, map } from 'rxjs';

import { Alerta } from '../../../shared/components/alerta/alerta';
import { Clasificacion } from '../../clasificacion/clasificacion';
import { CasoActual } from '../caso-actual/caso-actual';
import { MiEmpresa, MiSimulacion } from '../models/portal-estudiante.model';
import { PortalEstudianteService } from '../services/portal-estudiante.service';

type TabEstudiante = 'caso' | 'equipo';
type ErrorHttp = { message?: string; error?: { message?: string } };

const POLLING_MS = 5000;

function mensaje(err: ErrorHttp, porDefecto: string): string {
  return err?.error?.message ?? err?.message ?? porDefecto;
}

@Component({
  selector: 'app-simulacion-estudiante',
  imports: [RouterLink, Alerta, CasoActual, Clasificacion],
  templateUrl: './simulacion-estudiante.html',
  styleUrl: './simulacion-estudiante.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SimulacionEstudiante implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly portal = inject(PortalEstudianteService);

  readonly id = toSignal(
    this.route.paramMap.pipe(
      map((p) => {
        const n = Number(p.get('id'));
        return Number.isInteger(n) && n > 0 ? n : null;
      }),
    ),
    { initialValue: null },
  );

  readonly simulacion = signal<MiSimulacion | null>(null);
  readonly empresa = signal<MiEmpresa | null>(null);
  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);

  readonly tab = signal<TabEstudiante>('caso');

  readonly conteoInicio = signal<number | null>(null);

  readonly enSalaEspera = computed(() => {
    const estado = this.simulacion()?.estado;
    return estado === 'PROGRAMADA' || estado === 'BORRADOR';
  });

  readonly enPartida = computed(() => this.simulacion()?.estado === 'EN_CURSO');
  readonly finalizada = computed(() => this.simulacion()?.estado === 'FINALIZADA');

  private pollingSub: Subscription | null = null;
  private conteoTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    effect(() => {
      const simId = this.id();
      untracked(() => this.cargar(simId, true));
    });
  }

  ngOnDestroy(): void {
    this.detenerPolling();
    this.detenerConteo();
  }

  irA(tab: TabEstudiante): void {
    this.tab.set(tab);
  }

  inicial(nombre: string): string {
    return (nombre ?? '').trim().charAt(0).toUpperCase() || '?';
  }

  private cargar(simId: number | null, inicial: boolean): void {
    if (simId === null) {
      this.cargando.set(false);
      this.error.set('Simulación no válida.');
      return;
    }
    if (inicial) {
      this.cargando.set(true);
      this.error.set(null);
      this.detenerPolling();
    }

    const estadoPrevio = this.simulacion()?.estado ?? null;

    this.portal.misSimulaciones().subscribe({
      next: (lista) => {
        const encontrada = lista.find((s) => s.idSimulacion === simId) ?? null;
        if (!encontrada) {
          this.cargando.set(false);
          this.simulacion.set(null);
          this.error.set('No se encontró esta simulación en tu cuenta.');
          this.detenerPolling();
          return;
        }

        this.simulacion.set(encontrada);
        this.cargando.set(false);

        if (inicial || !this.empresa()) {
          this.cargarEmpresa(encontrada.idEmpresa);
        }

        if (!inicial && (estadoPrevio === 'PROGRAMADA' || estadoPrevio === 'BORRADOR') && encontrada.estado === 'EN_CURSO') {
          this.lanzarConteoInicio();
        }

        if (encontrada.estado === 'FINALIZADA') {
          this.detenerPolling();
        } else {
          this.iniciarPolling(simId);
        }
      },
      error: (err: ErrorHttp) => {
        if (inicial) {
          this.cargando.set(false);
          this.error.set(mensaje(err, 'No se pudo cargar la simulación.'));
        }
      },
    });
  }

  private cargarEmpresa(idEmpresa: number): void {
    this.portal.miEmpresa(idEmpresa).subscribe({
      next: (emp) => this.empresa.set(emp),
      error: () => this.empresa.set(null),
    });
  }

  private iniciarPolling(simId: number): void {
    if (this.pollingSub) return;
    this.pollingSub = interval(POLLING_MS).subscribe(() => {
      this.cargar(simId, false);
    });
  }

  private detenerPolling(): void {
    this.pollingSub?.unsubscribe();
    this.pollingSub = null;
  }

  private lanzarConteoInicio(): void {
    this.detenerConteo();
    this.tab.set('caso');
    this.conteoInicio.set(3);
    this.conteoTimer = setInterval(() => {
      const actual = this.conteoInicio();
      if (actual === null || actual <= 1) {
        this.detenerConteo();
        this.conteoInicio.set(null);
      } else {
        this.conteoInicio.set(actual - 1);
      }
    }, 950);
  }

  private detenerConteo(): void {
    if (this.conteoTimer !== null) {
      clearInterval(this.conteoTimer);
      this.conteoTimer = null;
    }
  }
}
