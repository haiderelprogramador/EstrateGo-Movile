import { HttpErrorResponse } from '@angular/common/http';

/** Detalle por campo que el backend agrega a un 400 de validación. */
export interface ErrorCampoApi {
  campo?: string;
  mensaje?: string;
}

/** Cuerpo de error del backend: `{ message, status, timestamp, errores? }`. */
export interface ErrorApi {
  message?: string;
  status?: number;
  timestamp?: string;
  errores?: ErrorCampoApi[];
}

/**
 * Cualquier cosa que llegue al `error:` de un subscribe: un HttpErrorResponse
 * real, o el objeto `{ status, message }` que lanzan los mocks / validaciones
 * locales de los servicios.
 */
export type ErrorHttp = HttpErrorResponse | { status?: number; message?: string; error?: unknown } | null | undefined;

/** Texto por defecto cuando el backend no trae `message` (o no hubo respuesta). */
const POR_STATUS: Record<number, string> = {
  0: 'No se pudo conectar con el servidor. Revisa tu conexión a internet e intenta de nuevo.',
  400: 'La solicitud no es válida. Revisa los datos e intenta de nuevo.',
  401: 'Tu sesión no es válida o venció. Inicia sesión de nuevo.',
  403: 'No tienes permiso para hacer esta acción.',
  404: 'El recurso que se pidió no existe en el servidor.',
  405: 'El servidor no admite esta operación.',
  413: 'El archivo es demasiado grande. Usa un Excel más liviano.',
  415: 'El formato enviado no es el que espera el servidor.',
  502: 'El servidor no está disponible en este momento. Intenta de nuevo en un minuto.',
  503: 'El servidor está arrancando o no está disponible. Intenta de nuevo en un minuto.',
  504: 'El servidor tardó demasiado en responder. Intenta de nuevo.',
};

function cuerpo(err: ErrorHttp): ErrorApi | null {
  const e = (err as { error?: unknown } | null)?.error;
  const esProgreso = typeof ProgressEvent !== 'undefined' && e instanceof ProgressEvent;
  return e && typeof e === 'object' && !esProgreso ? (e as ErrorApi) : null;
}

/** Los `errores[]` de un 400 como líneas "campo: mensaje" (vacío si no hay). */
export function erroresPorCampo(err: ErrorHttp): string[] {
  const lista = cuerpo(err)?.errores;
  if (!Array.isArray(lista)) {
    return [];
  }
  return lista
    .map((e) => [e?.campo, e?.mensaje].filter((x) => !!x && String(x).trim()).join(': '))
    .filter((linea) => linea.length > 0);
}

/**
 * Mensaje para mostrarle al usuario a partir de un error HTTP.
 *
 * Prioridad: `message` del backend (+ el detalle de `errores[]` si lo trae) →
 * `message` de un error local/mock → texto por status (404, 405, 413, 415…) →
 * `porDefecto`. Nunca muestra el texto técnico de Angular ("Http failure
 * response for …").
 */
export function mensajeDeError(err: ErrorHttp, porDefecto: string): string {
  const body = cuerpo(err);
  const detalle = erroresPorCampo(err);
  const status = (err as { status?: number } | null)?.status;

  let base = body?.message?.trim();
  if (!base && !(err instanceof HttpErrorResponse)) {
    // Errores locales de los servicios (validaciones, modo demo): { status, message }.
    base = (err as { message?: string } | null)?.message?.trim();
  }
  if (!base && typeof status === 'number') {
    base = POR_STATUS[status];
  }
  base = base || porDefecto;

  if (detalle.length === 0) {
    return base;
  }
  return `${base} ${detalle.join(' · ')}`;
}
