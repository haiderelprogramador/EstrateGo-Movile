import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { API_CONFIG, apiUrl } from '../../../core/api/api.config';
import { Panel } from './panel';

const CURSOS = apiUrl(API_CONFIG.endpoints.cursosDocente);

describe('Panel (Mis Cursos)', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Panel],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('muestra los cursos existentes como tarjetas rectangulares con enlace al detalle del curso', () => {
    const fixture = TestBed.createComponent(Panel);
    fixture.detectChanges();

    http.expectOne(CURSOS).flush([
      { id: 3, nombre: 'Gerencia A', cantidadEstudiantes: 18, cantidadSimulaciones: 2 },
      { id: 4, nombre: 'Finanzas B', cantidadEstudiantes: 0, cantidadSimulaciones: 0 },
    ]);
    fixture.detectChanges();

    const cards = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('.curso-rect');
    expect(cards.length).toBe(2);
    expect(cards[0].textContent).toContain('Gerencia A');
    expect(cards[0].textContent).toContain('18 estudiantes');
    expect(cards[0].getAttribute('href')).toBe('/docente/cursos/3');
  });

  it('muestra estado vacío cuando no hay cursos', () => {
    const fixture = TestBed.createComponent(Panel);
    fixture.detectChanges();
    http.expectOne(CURSOS).flush([]);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.panel__vacio')).toBeTruthy();
  });
});
