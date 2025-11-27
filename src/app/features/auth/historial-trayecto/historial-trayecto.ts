import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GoogleMapsModule } from '@angular/google-maps';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-historial-trayecto',
  standalone: true,
  imports: [CommonModule, GoogleMapsModule, HttpClientModule, FormsModule],
  templateUrl: './historial-trayecto.html',
  styleUrl: './historial-trayecto.scss'
})
export class HistorialTrayecto implements OnInit {

  vehiculos: any[] = [];
  vehiculoSeleccionado = '';
  fechaSeleccionada = '';

  trayectoPath: google.maps.LatLngLiteral[] = [];
  center: google.maps.LatLngLiteral = { lat: -26.1775, lng: -58.1781 };
  zoom = 13;

  inicio: google.maps.LatLngLiteral | null = null;
  fin: google.maps.LatLngLiteral | null = null;

  autoPos: google.maps.LatLngLiteral | null = null;
  autoIndex = 0;
  animando = false;
  intervalo: any = null;

  startMarkerOptions: google.maps.MarkerOptions = {
    icon: { url: 'http://maps.google.com/mapfiles/ms/icons/green-dot.png' }
  };

  endMarkerOptions: google.maps.MarkerOptions = {
    icon: { url: 'http://maps.google.com/mapfiles/ms/icons/red-dot.png' }
  };

  autoMarkerOptions: google.maps.MarkerOptions = {
    icon: {
      url: 'https://cdn-icons-png.flaticon.com/512/744/744465.png',
      scaledSize: new google.maps.Size(32, 32)
    }
  };

  polyOptions: google.maps.PolylineOptions = {
    strokeColor: '#10b981',
    strokeOpacity: 1,
    strokeWeight: 4
  };

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.cargarVehiculos();
  }

  // 🔹 Toast reutilizable
  mostrarToast(
    tipo: 'success' | 'error' | 'warning' | 'info',
    mensaje: string
  ) {
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: tipo,
      title: mensaje,
      showConfirmButton: false,
      timer: 2500,
      timerProgressBar: true,
      customClass: {
        popup: 'my-swal-toast'
      }
    });
  }

  cargarVehiculos() {
    this.http.get<any[]>('http://localhost:3000/api/vehiculos').subscribe({
      next: (data) => {
        this.vehiculos = data;
      },
      error: () => {
        this.mostrarToast('error', 'No se pudieron cargar los vehículos');
      }
    });
  }

  buscarTrayecto() {
    if (!this.vehiculoSeleccionado || !this.fechaSeleccionada) {
      this.mostrarToast('warning', 'Debes seleccionar un vehículo y una fecha');
      return;
    }

    const params = new URLSearchParams({
      vehiculo_id: this.vehiculoSeleccionado,
      from: this.fechaSeleccionada,
      to: this.fechaSeleccionada
    });

    this.http
      .get<{ path: google.maps.LatLngLiteral[] }>(
        `http://localhost:3000/api/historial-trayecto?${params}`
      )
      .subscribe({
        next: (res) => {
          this.trayectoPath = res.path;

          if (res.path.length > 0) {
            this.center = res.path[0];
            this.inicio = res.path[0];
            this.fin = res.path[res.path.length - 1];

            this.autoPos = null;
            this.autoIndex = 0;
            this.animando = false;
            clearInterval(this.intervalo);

            this.mostrarToast('success', 'Trayecto cargado correctamente');
          } else {
            this.mostrarToast('info', 'No se encontraron registros para esa fecha');
          }
        },
        error: () => {
          this.mostrarToast('error', 'Ocurrió un error al consultar el historial');
        }
      });
  }

  iniciarAnimacion() {
    if (!this.trayectoPath.length || this.animando) return;

    this.animando = true;
    this.autoIndex = 0;

    this.intervalo = setInterval(() => {
      if (this.autoIndex < this.trayectoPath.length) {
        this.autoPos = this.trayectoPath[this.autoIndex];
        this.autoIndex++;
      } else {
        clearInterval(this.intervalo);
        this.animando = false;
      }
    }, 300);
  }

  detenerAnimacion() {
    clearInterval(this.intervalo);
    this.animando = false;
  }
}
