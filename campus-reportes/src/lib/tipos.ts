export type Categoria = 'Obstaculo' | 'Infraestructura' | 'Otro';

export interface Reporte {
  id: string;
  created_at: string;
  user_id: string | null;
  categoria: Categoria;
  descripcion: string;
  latitud: number;
  longitud: number;
  accel_x: number | null;
  accel_y: number | null;
  accel_z: number | null;
  temperatura_c: number | null;
  humedad_pct: number | null;
  elevacion_m: number | null;
}

export type NuevoReporte = Omit<Reporte, 'id' | 'created_at'>;
