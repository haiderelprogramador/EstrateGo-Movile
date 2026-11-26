import { Routes } from '@angular/router';

/** Rutas de la feature del estudiante (carga perezosa desde app.routes.ts). */
export const ESTUDIANTE_ROUTES: Routes = [
  {
    path: 'simulaciones',
    title: 'Mis simulaciones · Estratego',
    loadComponent: () =>
      import('./mis-simulaciones/mis-simulaciones').then((m) => m.MisSimulaciones),
  },
  {
    path: 'simulaciones/:id',
    title: 'Simulación · Estratego',
    loadComponent: () =>
      import('./simulacion-estudiante/simulacion-estudiante').then((m) => m.SimulacionEstudiante),
  },
  {
    path: 'caso-actual',
    title: 'Caso actual · Estratego',
    loadComponent: () => import('./caso-actual/caso-actual').then((m) => m.CasoActual),
  },
  { path: '', pathMatch: 'full', redirectTo: 'simulaciones' },
  { path: '**', redirectTo: 'simulaciones' },
];
