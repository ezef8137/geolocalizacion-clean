import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-usuario',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './usuario.html',
  styleUrls: ['./usuario.scss']
})
export class Usuario {

  search = '';
  modalAbierto = false;

  form = {
    nombre: '',
    usuario: '',
    correo: '',
    password: '',
    rol: 'Chofer'
  };

  usuarios = [
    { nombre: 'Juan Pérez', usuario: 'jperez', correo: 'juan.perez@example.com', rol: 'Propietario', estado: 'Activo' },
    { nombre: 'María González', usuario: 'mgonzalez', correo: 'maria.gonzalez@example.com', rol: 'Chofer', estado: 'Activo' },
    { nombre: 'Carlos Rodríguez', usuario: 'crodriguez', correo: 'carlos.rodriguez@example.com', rol: 'Chofer', estado: 'Inactivo' }
  ];

  get total() { return this.usuarios.length; }
  get activos() { return this.usuarios.filter(u => u.estado === 'Activo').length; }
  get inactivos() { return this.usuarios.filter(u => u.estado === 'Inactivo').length; }

  filtrarUsuarios() {
    const q = this.search.toLowerCase();
    return this.usuarios.filter(u =>
      u.nombre.toLowerCase().includes(q) ||
      u.usuario.toLowerCase().includes(q) ||
      u.correo.toLowerCase().includes(q)
    );
  }

  abrirModal() { (window as any).openGlobalModal(); }

  cerrarModal() { this.modalAbierto = false; }

  guardarUsuario() {
    if (!this.form.nombre || !this.form.usuario || !this.form.correo || !this.form.password) {
      alert("Todos los campos son obligatorios.");
      return;
    }

    this.usuarios.push({ ...this.form, estado: 'Activo' });
    this.cerrarModal();
  }
}
