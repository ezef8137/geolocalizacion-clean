import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DOCUMENT } from '@angular/common';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class Login {
  private fb = inject(FormBuilder);
  private doc = inject(DOCUMENT);

  ngOnInit()  { this.doc.body.classList.add('no-scroll'); }
  ngOnDestroy(){ this.doc.body.classList.remove('no-scroll');}

  // Ya no existe el modo oscuro
  lang = signal<'es' | 'en'>('es');
  hide = signal(true);

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    alert('Formulario válido');
  }
}
