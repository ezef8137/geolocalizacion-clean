import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, HttpClientModule],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.scss'],
})
export class DashboardComponent implements OnInit {

  desviosHoy = signal<number>(0);
  listaDesvios = signal<any[]>([]);

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.cargarDesvios();
    setInterval(() => this.cargarDesvios(), 15000);
  }

  cargarDesvios() {
    this.http.get<any[]>('http://localhost:3000/api/alertas/desvios/hoy')
      .subscribe({
        next: data => {
          // si detalle viene como string -> parsearlo
          const parsed = data.map(a => ({
            ...a,
            detalle: typeof a.detalle === 'string'
              ? JSON.parse(a.detalle)
              : a.detalle
          }));

          this.listaDesvios.set(parsed);
          this.desviosHoy.set(parsed.length);
        },
        error: () => console.error("Error cargando desvíos")
      });
  }
}
