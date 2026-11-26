import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import * as XLSX from 'xlsx';

import { API_CONFIG, apiUrl } from '../../../core/api/api.config';
import { GestionEstudiantes } from './gestion-estudiantes';

const CURSOS = apiUrl(API_CONFIG.endpoints.cursosDocente);

function archivoDesdeFilas(filas: Record<string, unknown>[]): File {
  const hoja = XLSX.utils.json_to_sheet(filas);
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, 'Hoja1');
  const buffer = XLSX.write(libro, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return new File([buffer], 'estudiantes.xlsx');
}

function eventoConArchivo(archivo: File): Event {
  const input = document.createElement('input');
  input.type = 'file';
  Object.defineProperty(input, 'files', { value: [archivo] });
  return { target: input } as unknown as Event;
}

describe('GestionEstudiantes', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [GestionEstudiantes],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function montar() {
    const fixture = TestBed.createComponent(GestionEstudiantes);
    fixture.detectChanges();
    if (!API_CONFIG.demoMode) {
      http.expectOne(CURSOS).flush([]);
    }
    return fixture;
  }

  function abrirCurso(fixture: ReturnType<typeof TestBed.createComponent<GestionEstudiantes>>) {
    const cmp = fixture.componentInstance;
    cmp.nombreCurso.set('Curso de prueba');
    cmp.crearCurso();
    if (!API_CONFIG.demoMode) {
      http.expectOne({ method: 'POST', url: CURSOS }).flush({ id: 12, nombre: 'Curso de prueba' });
    }
    const curso = cmp.cursos()[0];
    cmp.seleccionarCurso(curso.id);
    if (API_CONFIG.disponible.listarEstudiantes) {
      http
        .match(`${apiUrl(API_CONFIG.endpoints.estudiantes)}?idCurso=${curso.id}`)
        .forEach((r) => r.flush([]));
    }
    fixture.detectChanges();
    return curso;
  }

  it('arranca cargando la lista de cursos del docente', () => {
    const fixture = montar();
    expect(fixture.componentInstance.estado()).toBe('inicial');
    expect(fixture.componentInstance.filas().length).toBe(0);
    expect(fixture.componentInstance.cursoActual()).toBeNull();
  });

  it('al seleccionar un curso abre su espacio de trabajo y pide los estudiantes de ese curso', () => {
    const fixture = montar();
    const curso = abrirCurso(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(fixture.componentInstance.cursoActual()?.id).toBe(curso.id);
    expect(host.textContent).not.toContain('Equipos formados');
    expect(host.querySelector('a[href="/docente/empresas"]')).toBeTruthy();
  });

  it('crea y elimina cursos contra el backend', () => {
    const fixture = montar();
    const cmp = fixture.componentInstance;
    cmp.nombreCurso.set('Gerencia 2026-2');
    cmp.crearCurso();
    if (!API_CONFIG.demoMode) {
      const reqCrear = http.expectOne({ method: 'POST', url: CURSOS });
      expect(reqCrear.request.body).toEqual({ nombre: 'Gerencia 2026-2' });
      reqCrear.flush({ id: 15, nombre: 'Gerencia 2026-2' });
    }
    expect(cmp.cursos().map((c) => c.nombre)).toEqual(['Gerencia 2026-2']);

    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);
    cmp.eliminarCurso(cmp.cursos()[0]);
    if (!API_CONFIG.demoMode) {
      http.expectOne({ method: 'DELETE', url: `${CURSOS}/15` }).flush(null);
    }
    expect(cmp.cursos()).toEqual([]);
    confirmar.mockRestore();
  });

  it('lee edad y género del Excel y los conserva en la previsualización', async () => {
    const fixture = montar();
    const archivo = archivoDesdeFilas([
      {
        Correo: 'ana@uni.edu',
        Nombre: 'Ana Pérez',
        'Número de identificación': '1094567890',
        Edad: '20',
        Género: 'Femenino',
      },
    ]);

    await fixture.componentInstance.onArchivo(eventoConArchivo(archivo));
    fixture.detectChanges();

    const fila = fixture.componentInstance.filas()[0];
    expect(fila.estado).toBe('ok');
    expect(fila.edad).toBe('20');
    expect(fila.genero).toBe('Femenino');
  });

  it.runIf(!API_CONFIG.demoMode)('confirmar() sube el Excel con idCurso al backend y refresca la tabla', async () => {
    const fixture = montar();
    const curso = abrirCurso(fixture);
    const archivo = archivoDesdeFilas([
      {
        Correo: 'nueva.prueba@uni.edu',
        Nombre: 'Estudiante Prueba',
        'Número de identificación': '1000000001',
        Edad: '21',
        Género: 'M',
      },
    ]);

    await fixture.componentInstance.onArchivo(eventoConArchivo(archivo));
    fixture.componentInstance.confirmar();

    const req = http.expectOne({
      method: 'POST',
      url: `${apiUrl(API_CONFIG.endpoints.estudiantesCargaMasiva)}?idCurso=${curso.id}`,
    });
    expect(req.request.body instanceof FormData).toBe(true);
    expect((req.request.body as FormData).get('archivo')).toBe(archivo);
    req.flush({
      creados: [
        {
          id: 77,
          nombre: 'Estudiante Prueba',
          correo: 'nueva.prueba@uni.edu',
          numeroIdentificacion: '1000000001',
          edad: 21,
          genero: 'M',
          rol: 'ESTUDIANTE',
          contrasenaGenerada: 'Usu-001-1000000001!',
        },
      ],
      errores: [],
    });
    fixture.detectChanges();

    expect(fixture.componentInstance.estado()).toBe('resultado');
    expect(fixture.componentInstance.resultado()?.creados[0].id).toBe('77');
    if (API_CONFIG.disponible.listarEstudiantes) {
      http
        .expectOne(`${apiUrl(API_CONFIG.endpoints.estudiantes)}?idCurso=${curso.id}`)
        .flush([{ id: 77, nombre: 'Estudiante Prueba', correo: 'nueva.prueba@uni.edu' }]);
    }
    expect(fixture.componentInstance.estudiantesCargados().map((e) => e.id)).toContain('77');
  });
});
