import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet],
  templateUrl: './auth-layout.html',
  styleUrl: './auth-layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthLayout {
  readonly stats = [
    { valor: '3', etiqueta: 'áreas de decisión' },
    { valor: '48', etiqueta: 'equipos activos' },
    { valor: '12', etiqueta: 'trimestres' },
  ];
}
