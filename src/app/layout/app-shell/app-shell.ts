import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';
import { RefrescoService } from '../../core/services/refresco.service';
import { Rol } from '../../core/models/rol.enum';
import { Badge } from '../../shared/components/badge/badge';
import { Icono, NombreIcono } from '../../shared/components/icono/icono';
import { DeslizarActualizar } from '../../shared/directives/deslizar-actualizar';

interface ItemNav {
  ruta: string;
  texto: string;
  /** Etiqueta corta para la barra inferior de móvil (si no se da, usa `texto`). */
  corto?: string;
  icono: NombreIcono;
  enBarraInferior?: boolean;
}
interface GrupoNav {
  titulo: string;
  items: ItemNav[];
}

@Component({
  selector: 'app-app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Badge, Icono, DeslizarActualizar],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppShell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly refresco = inject(RefrescoService);

  readonly refrescando = this.refresco.refrescando;

  readonly usuario = this.auth.usuarioActual;
  readonly esDocente = computed(() => this.usuario()?.rol === Rol.DOCENTE);
  readonly iniciales = computed(() => {
    const partes = (this.usuario()?.nombre ?? 'U').trim().split(/\s+/).filter(Boolean);
    return partes.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('') || 'U';
  });

  readonly trimestre = signal('Trimestre 3 · 2026');
  readonly menuMovilAbierto = signal(false);

  readonly grupos = computed<GrupoNav[]>(() => {
    if (this.esDocente()) {
      return [
        {
          titulo: 'Administración',
          items: [
            { ruta: '/docente/panel', texto: 'Mis cursos', corto: 'Cursos', icono: 'grid', enBarraInferior: false },
            { ruta: '/docente/casos', texto: 'Casos', corto: 'Casos', icono: 'file', enBarraInferior: false },
          ],
        },
      ];
    }
    return [
      {
        titulo: 'Mi simulación',
        items: [
          { ruta: '/estudiante/simulaciones', texto: 'Mis simulaciones', corto: 'Simulaciones', icono: 'grid', enBarraInferior: false },
        ],
      },
    ];
  });

  readonly itemsMovil = computed<ItemNav[]>(() =>
    (this.grupos()[0]?.items ?? []).filter((item) => item.enBarraInferior !== false),
  );

  readonly itemsMenuMovil = computed<ItemNav[]>(() =>
    (this.grupos()[0]?.items ?? []).filter((item) => item.enBarraInferior === false),
  );

  alternarMenuMovil(): void {
    this.menuMovilAbierto.set(!this.menuMovilAbierto());
  }

  cerrarMenuMovil(): void {
    this.menuMovilAbierto.set(false);
  }

  recargar(): void {
    this.refresco.solicitar();
  }

  salir(): void {
    this.menuMovilAbierto.set(false);
    this.auth.logout();
    void this.router.navigate(['/auth/login']);
  }
}
