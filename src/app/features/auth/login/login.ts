import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { AuthService } from '../../../core/services/auth.service';
import { Rol } from '../../../core/models/rol.enum';
import { Alerta } from '../../../shared/components/alerta/alerta';
import { mensajeDeError } from '../../../core/api/api-error';

/** A partir de cuánto tiempo sin respuesta se avisa que el servidor está arrancando. */
export const ESPERA_AVISO_MS = 5000;

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, Alerta],
  templateUrl: './login.html',
  styleUrl: './login.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.limpiarAvisoLento());
  }

  readonly enviando = signal(false);
  readonly error = signal<string | null>(null);
  /**
   * true cuando el login lleva más de {@link ESPERA_AVISO_MS} sin responder.
   * El backend en Render (plan gratis) se duerme si nadie lo usa; la primera
   * petición puede tardar cerca de un minuto mientras arranca, y sin aviso
   * parece que la app se colgó.
   */
  readonly servidorLento = signal(false);
  private avisoLento: ReturnType<typeof setTimeout> | null = null;
  readonly verContrasena = signal(false);

  readonly form = this.fb.group({
    correo: ['', [Validators.required, Validators.email]],
    contrasena: ['', [Validators.required]],
  });

  enviar(): void {
    if (this.form.invalid || this.enviando()) {
      this.form.markAllAsTouched();
      return;
    }

    this.enviando.set(true);
    this.error.set(null);
    this.limpiarAvisoLento();
    this.avisoLento = setTimeout(() => this.servidorLento.set(true), ESPERA_AVISO_MS);

    this.auth.login(this.form.getRawValue()).subscribe({
      next: (res) => {
        this.enviando.set(false);
        this.limpiarAvisoLento();
        this.redirigirPorRol(res.usuario.rol);
      },
      error: (err) => {
        this.enviando.set(false);
        this.limpiarAvisoLento();
        this.error.set(mensajeDeError(err, 'No se pudo iniciar sesión. Intenta de nuevo.'));
      },
    });
  }

  private limpiarAvisoLento(): void {
    if (this.avisoLento !== null) {
      clearTimeout(this.avisoLento);
      this.avisoLento = null;
    }
    this.servidorLento.set(false);
  }

  private redirigirPorRol(rol: Rol): void {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    if (returnUrl) {
      void this.router.navigateByUrl(returnUrl);
      return;
    }
    if (rol === Rol.DOCENTE) {
      void this.router.navigate(['/docente/panel']);
      return;
    }
    void this.router.navigate(['/estudiante/simulaciones']);
  }
}
