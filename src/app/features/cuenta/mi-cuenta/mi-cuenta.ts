import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { startWith } from 'rxjs';

import { Rol } from '../../../core/models/rol.enum';
import { AuthService } from '../../../core/services/auth.service';
import { contrasenaSegura, mensajeErrorContrasena } from '../../../core/validators/contrasena.validator';
import { Alerta } from '../../../shared/components/alerta/alerta';

function validarContrasenas(grupo: AbstractControl): ValidationErrors | null {
  const actual = grupo.get('contrasenaActual')?.value;
  const nueva = grupo.get('contrasenaNueva')?.value;
  const confirmar = grupo.get('confirmar')?.value;
  const errores: ValidationErrors = {};
  if (nueva && nueva === actual) {
    errores['igualActual'] = true;
  }
  if (confirmar && nueva !== confirmar) {
    errores['noCoincide'] = true;
  }
  return Object.keys(errores).length > 0 ? errores : null;
}

@Component({
  selector: 'app-mi-cuenta',
  imports: [ReactiveFormsModule, Alerta],
  templateUrl: './mi-cuenta.html',
  styleUrl: './mi-cuenta.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MiCuenta {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router, { optional: true });

  readonly usuario = this.auth.usuarioActual;
  readonly enviando = signal(false);
  readonly error = signal<string | null>(null);
  readonly exito = signal<string | null>(null);
  readonly verContrasenas = signal(false);
  readonly mostrandoFormulario = signal(false);

  readonly esDocente = computed(() => this.usuario()?.rol === Rol.DOCENTE);

  readonly iniciales = computed(() => {
    const nombre = this.usuario()?.nombre?.trim() ?? '';
    if (!nombre) return 'US';
    const partes = nombre.split(/\s+/).filter(Boolean);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
  });

  readonly form = this.fb.group(
    {
      contrasenaActual: ['', Validators.required],
      contrasenaNueva: ['', [Validators.required, contrasenaSegura()]],
      confirmar: ['', Validators.required],
    },
    { validators: validarContrasenas },
  );

  private readonly valorNueva = toSignal(
    this.form.controls.contrasenaNueva.valueChanges.pipe(startWith('')),
    { initialValue: '' },
  );

  readonly requisitos = computed(() => {
    const v = this.valorNueva();
    return [
      { etiqueta: '8 a 72 caracteres', cumplido: v.length >= 8 && v.length <= 72 },
      { etiqueta: 'Una mayúscula', cumplido: /[A-Z]/.test(v) },
      { etiqueta: 'Una minúscula', cumplido: /[a-z]/.test(v) },
      { etiqueta: 'Un número', cumplido: /\d/.test(v) },
      { etiqueta: 'Un símbolo', cumplido: /[^A-Za-z0-9]/.test(v) },
    ];
  });

  abrirFormulario(): void {
    this.error.set(null);
    this.exito.set(null);
    this.form.reset();
    this.mostrandoFormulario.set(true);
  }

  cancelarFormulario(): void {
    this.error.set(null);
    this.form.reset();
    this.verContrasenas.set(false);
    this.mostrandoFormulario.set(false);
  }

  errorContrasenaNueva(): string | null {
    const reglas = mensajeErrorContrasena(this.form.controls.contrasenaNueva.errors);
    if (reglas) {
      return reglas;
    }
    return this.form.hasError('igualActual') ? 'Tiene que ser distinta de la contraseña actual.' : null;
  }

  enviar(): void {
    if (this.form.invalid || this.enviando()) {
      this.form.markAllAsTouched();
      return;
    }

    this.enviando.set(true);
    this.error.set(null);
    this.exito.set(null);

    const { contrasenaActual, contrasenaNueva } = this.form.getRawValue();
    this.auth.cambiarContrasena({ contrasenaActual, contrasenaNueva }).subscribe({
      next: (res) => {
        this.enviando.set(false);
        this.exito.set(res?.message || 'Contraseña actualizada correctamente.');
        this.form.reset();
        this.verContrasenas.set(false);
        this.mostrandoFormulario.set(false);
      },
      error: (err: { message?: string; error?: { message?: string } }) => {
        this.enviando.set(false);
        this.error.set(err?.error?.message ?? err?.message ?? 'No se pudo cambiar la contraseña.');
      },
    });
  }

  cerrarSesion(): void {
    this.auth.logout();
    void this.router?.navigate(['/auth/login']);
  }
}
