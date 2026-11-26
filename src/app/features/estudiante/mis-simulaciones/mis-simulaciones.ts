import { ChangeDetectionStrategy, Component, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';

import { RefrescoService } from '../../../core/services/refresco.service';
import { Alerta } from '../../../shared/components/alerta/alerta';
import { MiSimulacion } from '../models/portal-estudiante.model';
import { PortalEstudianteService } from '../services/portal-estudiante.service';

type ErrorHttp = { message?: string; error?: { message?: string } };

const TEMAS = ['estrategia', 'finanzas', 'mercado', 'gerencia'] as const;

function mensaje(err: ErrorHttp, porDefecto: string): string {
  return err?.error?.message ?? err?.message ?? porDefecto;
}

@Component({
  selector: 'app-mis-simulaciones',
  imports: [RouterLink, Alerta],
  templateUrl: './mis-simulaciones.html',
  styleUrl: './mis-simulaciones.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MisSimulaciones {
  private readonly portal = inject(PortalEstudianteService);
  private readonly refresco = inject(RefrescoService);

  readonly simulaciones = signal<MiSimulacion[]>([]);
  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);

  constructor() {
    this.cargar();
    effect(() => {
      const tick = this.refresco.tick();
      if (tick > 0) {
        untracked(() => this.cargar());
      }
    });
  }

  temaDe(sim: MiSimulacion, index: number): string {
    if (sim.estado === 'EN_CURSO') return 'finanzas';
    return TEMAS[(sim.idSimulacion || index) % TEMAS.length];
  }

  etiquetaEstado(estado: string): string {
    switch (estado) {
      case 'EN_CURSO':
        return 'En partida';
      case 'PROGRAMADA':
        return 'Programada';
      case 'FINALIZADA':
        return 'Finalizada';
      default:
        return 'Borrador';
    }
  }

  textoAccion(estado: string): string {
    switch (estado) {
      case 'EN_CURSO':
        return 'Entrar a la partida →';
      case 'PROGRAMADA':
        return 'Entrar a sala de espera →';
      case 'FINALIZADA':
        return 'Ver resultados →';
      default:
        return 'Abrir →';
    }
  }

  private cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.portal.misSimulaciones().subscribe({
      next: (lista) => {
        this.simulaciones.set(lista);
        this.cargando.set(false);
      },
      error: (err: ErrorHttp) => {
        this.cargando.set(false);
        this.error.set(mensaje(err, 'No se pudieron cargar tus simulaciones.'));
      },
    });
  }
}
