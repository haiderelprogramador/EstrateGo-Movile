import { HttpErrorResponse } from '@angular/common/http';

import { erroresPorCampo, mensajeDeError } from './api-error';

const http = (status: number, error: unknown) =>
  new HttpErrorResponse({ status, error, url: 'https://estratego-backend.onrender.com/api/x' });

describe('mensajeDeError', () => {
  it('usa el message del backend', () => {
    expect(mensajeDeError(http(404, { message: 'No existe la ruta /api/x', status: 404 }), 'def')).toBe(
      'No existe la ruta /api/x',
    );
  });

  it('agrega el detalle de errores[] (campo: mensaje) de un 400', () => {
    const err = http(400, {
      message: 'Datos inválidos',
      status: 400,
      errores: [
        { campo: 'correo', mensaje: 'no es válido' },
        { campo: 'contrasena', mensaje: 'es obligatoria' },
      ],
    });
    expect(mensajeDeError(err, 'def')).toBe('Datos inválidos correo: no es válido · contrasena: es obligatoria');
    expect(erroresPorCampo(err)).toEqual(['correo: no es válido', 'contrasena: es obligatoria']);
  });

  it.each([
    [404, 'no existe'],
    [405, 'no admite'],
    [413, 'demasiado grande'],
    [415, 'formato'],
  ])('sin message, el %s tiene un texto propio (no el de Angular)', (status, fragmento) => {
    const msg = mensajeDeError(http(status, null), 'def');
    expect(msg).toContain(fragmento);
    expect(msg).not.toContain('Http failure');
  });

  it('status 0 (sin conexión) da un texto entendible', () => {
    const err = new HttpErrorResponse({ status: 0, error: new ProgressEvent('error') });
    expect(mensajeDeError(err, 'def')).toContain('No se pudo conectar');
  });

  it('respeta el message de un error local o mock', () => {
    expect(mensajeDeError({ status: 400, message: 'Falta el archivo Excel.' }, 'def')).toBe('Falta el archivo Excel.');
  });

  it('cae en el texto por defecto si no hay nada', () => {
    expect(mensajeDeError(undefined, 'No se pudo cargar.')).toBe('No se pudo cargar.');
  });
});
