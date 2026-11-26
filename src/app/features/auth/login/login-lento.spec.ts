import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';

import { AuthService } from '../../../core/services/auth.service';
import { AuthResponse } from '../../../core/models/usuario.model';
import { Rol } from '../../../core/models/rol.enum';
import { ESPERA_AVISO_MS, Login } from './login';

describe('Login — aviso de servidor arrancando (Render)', () => {
  let respuesta: Subject<AuthResponse>;

  beforeEach(() => {
    vi.useFakeTimers();
    respuesta = new Subject<AuthResponse>();
    TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        // Cualquier ruta destino (p. ej. /docente/panel tras el login) resuelve vacía.
        provideRouter([{ path: '**', children: [] }]),
        { provide: AuthService, useValue: { login: () => respuesta.asObservable() } },
      ],
    });
  });

  afterEach(() => vi.useRealTimers());

  function llenarYEnviar(c: Login): void {
    c.form.setValue({ correo: 'docente@example.com', contrasena: 'x' });
    c.enviar();
  }

  it('no avisa antes de 5 s, avisa después, y quita el aviso al responder', () => {
    const c = TestBed.createComponent(Login).componentInstance;
    llenarYEnviar(c);

    vi.advanceTimersByTime(ESPERA_AVISO_MS - 1);
    expect(c.servidorLento()).toBe(false);

    vi.advanceTimersByTime(1);
    expect(c.servidorLento()).toBe(true);

    respuesta.next({ token: 't', usuario: { id: '1', nombre: 'D', correo: 'docente@example.com', numeroIdentificacion: '1', rol: Rol.DOCENTE } as AuthResponse['usuario'] });
    expect(c.servidorLento()).toBe(false);
  });

  it('quita el aviso si el login falla y muestra el message del backend', () => {
    const c = TestBed.createComponent(Login).componentInstance;
    llenarYEnviar(c);
    vi.advanceTimersByTime(ESPERA_AVISO_MS);
    expect(c.servidorLento()).toBe(true);

    respuesta.error({ status: 401, error: { message: 'Correo o contraseña incorrectos.', status: 401 } });
    expect(c.servidorLento()).toBe(false);
    expect(c.error()).toBe('Correo o contraseña incorrectos.');
  });
});
