import {
  Component,
  ViewChild,
  ElementRef,
  OnInit,
  AfterViewInit,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GoogleMap, GoogleMapsModule } from '@angular/google-maps';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import Swal from 'sweetalert2';

declare const google: any;

@Component({
  selector: 'app-ruta',
  standalone: true,
  imports: [CommonModule, FormsModule, GoogleMapsModule, HttpClientModule],
  templateUrl: './ruta.html',
  styleUrls: ['./ruta.scss']
})
export class Ruta implements OnInit, AfterViewInit {

  @ViewChild(GoogleMap) map!: GoogleMap;
  @ViewChild('origenInput') origenInput!: ElementRef<HTMLInputElement>;
  @ViewChild('destinoInput') destinoInput!: ElementRef<HTMLInputElement>;

  seguimientoActivo: boolean = true;

  autoMarker!: google.maps.Marker;

  modo: 'admin' | 'chofer' = 'admin';
  origen = '';
  destino = '';
  instrucciones: string[] = [];

  distanciaEstim: string = '--';
  tiempoEstim: string = '--';

  vehiculos: any[] = [];
  rutasHoy: any[] = [];

  center: google.maps.LatLngLiteral = { lat: -26.1845, lng: -58.175 };
  zoom = 13;

  directionsService!: google.maps.DirectionsService;
  directionsRenderer!: google.maps.DirectionsRenderer;

  // RUTA PLANIFICADA
  rutaGeo: google.maps.LatLngLiteral[] = [];
  trackRoutePath: google.maps.LatLngLiteral[] = [];

  // RECORRIDO REAL
  trackRealPath: google.maps.LatLngLiteral[] = [];

  vehiculoId = 1;
  apiBase = 'http://localhost:3000';

  constructor(private http: HttpClient, private cd: ChangeDetectorRef) {}

  mostrarToast(tipo: any, mensaje: string) {
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: tipo,
      title: mensaje,
      showConfirmButton: false,
      timer: 2500,
      timerProgressBar: true
    });
  }

  ngOnInit() {
    if (this.modo === 'admin') {
      this.cargarVehiculos();
      this.cargarRutasHoy();
    }

    if (this.modo === 'chofer') {
      this.cargarRutaAsignadaParaChofer();
    }

    this.directionsService = new google.maps.DirectionsService();
  }

  ngAfterViewInit() {
    this.waitForMapReady();
  }

  private waitForMapReady() {
    if (!this.map || !this.map.googleMap) {
      setTimeout(() => this.waitForMapReady(), 200);
      return;
    }

    this.directionsRenderer = new google.maps.DirectionsRenderer({
      suppressMarkers: false,
      polylineOptions: { strokeColor: '#22c55e', strokeWeight: 5 }
    });

    this.directionsRenderer.setMap(this.map.googleMap);

    // seguimiento real
    this.cargarTrayectoReal();
    setInterval(() => this.cargarTrayectoReal(), 7000);

    if (this.modo === 'admin') {
      setTimeout(() => this.initAutocomplete(), 300);
    }
  }

  initAutocomplete() {
    const opts = { componentRestrictions: { country: 'ar' } };

    const acOrigen = new google.maps.places.Autocomplete(
      this.origenInput.nativeElement, opts
    );
    const acDestino = new google.maps.places.Autocomplete(
      this.destinoInput.nativeElement, opts
    );

    acOrigen.addListener('place_changed', () => {
      const p = acOrigen.getPlace();
      this.origen = p?.formatted_address || this.origenInput.nativeElement.value;
    });

    acDestino.addListener('place_changed', () => {
      const p = acDestino.getPlace();
      this.destino = p?.formatted_address || this.destinoInput.nativeElement.value;
    });
  }

  // =============================
  //   🔥 TRAZAR RUTA PLANIFICADA
  // =============================
  trazarRuta() {
    if (!this.origen || !this.destino) {
      this.mostrarToast('warning', 'Debes ingresar origen y destino');
      return;
    }

    const req: google.maps.DirectionsRequest = {
      origin: this.origen,
      destination: this.destino,
      travelMode: google.maps.TravelMode.DRIVING
    };

    this.directionsService.route(req, (result, status) => {
      if (status !== 'OK' || !result) {
        this.mostrarToast('error', 'No se pudo trazar la ruta');
        return;
      }

      this.rutaGeo = [];
      this.trackRealPath = [];
      this.directionsRenderer.setDirections(result);

      const b = new google.maps.LatLngBounds();
      result.routes[0].overview_path.forEach((p: any) => {
        const point = { lat: p.lat(), lng: p.lng() };
        this.rutaGeo.push(point);
        b.extend(p);
      });

      this.trackRoutePath = [...this.rutaGeo];
      this.map.googleMap?.fitBounds(b, 48);

      const leg = result.routes[0].legs[0];

      if (leg.distance && leg.duration) {
        this.distanciaEstim = (leg.distance.value / 1000).toFixed(1);
        this.tiempoEstim = Math.round(leg.duration.value / 60).toString();
      } else {
        this.distanciaEstim = '--';
        this.tiempoEstim = '--';
      }

      this.extraerInstrucciones(result);
      this.mostrarToast('success', 'Ruta trazada correctamente');
    });
  }

  extraerInstrucciones(result: google.maps.DirectionsResult) {
    const steps = result.routes[0].legs[0].steps;
    this.instrucciones = steps.map(s => s.instructions);
  }

  // =============================
  //  🔥 SEGUIMIENTO REAL DEL VEHÍCULO
  // =============================
  cargarTrayectoReal() {

  if (!this.seguimientoActivo) return;

  // 🔥 TOMAR SOLO EL DÍA ACTUAL (compatibilidad con MySQL)
  const now = new Date();

  // Desde las 00:00:00 de hoy
  const from = new Date(now);
  from.setHours(0, 0, 0, 0);

  // Hasta las 23:59:59 de hoy
  const to = new Date(now);
  to.setHours(23, 59, 59, 999);

  const url = `${this.apiBase}/api/vehicles/${this.vehiculoId}/tracks?from=${from.toISOString()}&to=${to.toISOString()}`;

  this.http.get<any>(url).subscribe({
    next: geo => {

      const line = geo.features?.find((f: any) => f.geometry?.type === 'LineString');
      if (!line) return;

      const coords = line.geometry.coordinates.map((c: any[]) => ({
        lat: Number(c[1]),
        lng: Number(c[0])
      }));

      this.trackRealPath = coords;

      if (!coords.length) return;

      const ultima = coords[coords.length - 1];
      const gmap = this.map.googleMap!;

      if (!this.autoMarker) {
        this.autoMarker = new google.maps.Marker({
          position: ultima,
          map: gmap,
          title: 'Vehículo',
          icon: {
            url: "https://cdn-icons-png.flaticon.com/512/744/744465.png",
            scaledSize: new google.maps.Size(40, 40)
          }
        });
      } else {
        this.autoMarker.setPosition(ultima);
      }

      gmap.panTo(ultima);

      this.center = ultima;
      this.zoom = 16;
    },

    error: err => {
      console.error("❌ Error cargando tracks:", err);
    }
  });
}

  // =============================
  //   🔥 VER RUTA ASIGNADA
  // =============================
  verRutaEnMapa(ruta: any) {
    this.seguimientoActivo = false;
    this.trackRealPath = [];

    const req: google.maps.DirectionsRequest = {
      origin: ruta.origen,
      destination: ruta.destino,
      travelMode: google.maps.TravelMode.DRIVING
    };

    this.directionsService.route(req, (result, status) => {

      if (status === 'OK' && result) {
        this.directionsRenderer.setDirections(result);

        const b = new google.maps.LatLngBounds();
        result.routes[0].overview_path.forEach((p: any) => b.extend(p));
        this.map.googleMap?.fitBounds(b, 48);

        this.mostrarToast('info', 'Mostrando ruta asignada');
      } else {
        this.mostrarToast('error', 'No se pudo mostrar la ruta');
      }
    });
  }

  reanudarSeguimiento() {
    this.seguimientoActivo = true;
    this.mostrarToast('success', 'Seguimiento reanudado');
    this.cargarTrayectoReal();
  }

  // =============================
  //   🔥 CARGAR RUTA PARA CHOFER
  // =============================
  cargarRutaAsignadaParaChofer() {
    this.http.get<any>(`${this.apiBase}/api/rutas-asignadas/${this.vehiculoId}`)
      .subscribe({
        next: ruta => {
          if (!ruta) {
            this.mostrarToast('info', 'No tienes rutas asignadas');
            return;
          }

          this.origen = ruta.origen;
          this.destino = ruta.destino;

          try {
            const parsed = typeof ruta.ruta_geo === 'string'
              ? JSON.parse(ruta.ruta_geo)
              : ruta.ruta_geo;

            this.rutaGeo = parsed.map((p: any) => ({
              lat: parseFloat(p.lat),
              lng: parseFloat(p.lng)
            }));

          } catch {
            this.rutaGeo = [];
          }

          this.trackRoutePath = [...this.rutaGeo];
          this.trazarRuta();
        },
        error: () => this.mostrarToast('error', 'Error cargando ruta asignada')
      });
  }

  guardarRutaAsignada() {
    const payload = {
      vehiculo_id: this.vehiculoId,
      origen: this.origen,
      destino: this.destino,
      fecha: new Date().toISOString().slice(0, 10),
      asignado_por: 1,
      ruta_geo: this.rutaGeo
    };

    this.http.post(`${this.apiBase}/api/rutas-asignadas`, payload)
      .subscribe({
        next: () => {
          this.mostrarToast('success', 'Ruta asignada correctamente');
          this.cargarRutasHoy();
        },
        error: () => this.mostrarToast('error', 'Error al asignar ruta')
      });
  }

  cargarVehiculos() {
    this.http.get<any[]>(`${this.apiBase}/api/vehiculos`)
      .subscribe({ next: data => this.vehiculos = data });
  }

  cargarRutasHoy() {
    this.http.get<any[]>(`${this.apiBase}/api/rutas-asignadas/hoy`)
      .subscribe({ next: data => this.rutasHoy = data });
  }
}
