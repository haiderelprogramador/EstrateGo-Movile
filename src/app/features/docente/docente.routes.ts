import { Routes } from '@angular/router';

/**
 * Rutas de la feature del docente. Carga perezosa desde `app.routes.ts` bajo
 * `/docente`, dentro del AppShell y protegidas por authGuard + roleGuard.
 */
export const DOCENTE_ROUTES: Routes = [
  {
    path: 'panel',
    title: 'Mis cursos · Estratego',
    loadComponent: () => import('./panel/panel').then((m) => m.Panel),
  },
  {
    path: 'cursos/:id',
    title: 'Curso · Estratego',
    loadComponent: () => import('./cursos/curso-detalle').then((m) => m.CursoDetalle),
  },
  {
    path: 'simulaciones/:id',
    title: 'Simulación · Estratego',
    loadComponent: () =>
      import('./simulaciones/simulacion-detalle').then((m) => m.SimulacionDetalle),
  },
  {
    path: 'casos',
    title: 'Casos · Estratego',
    loadComponent: () => import('./casos/casos').then((m) => m.Casos),
  },
  {
    path: 'estudiantes',
    title: 'Estudiantes · Estratego',
    loadComponent: () =>
      import('./gestion-estudiantes/gestion-estudiantes').then((m) => m.GestionEstudiantes),
  },
  {
    path: 'empresas',
    title: 'Empresas · Estratego',
    loadComponent: () => import('./empresas/empresas').then((m) => m.Empresas),
  },
  { path: '', pathMatch: 'full', redirectTo: 'panel' },
];
