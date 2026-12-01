// Estos números tienen que coincidir con contracts/pura-vida-slots/src/premio.rs
// y con las constantes de lib.rs. La página los muestra; quien paga es el contrato.

export const SYMBOLS = [
  { id: 0, name: "Café", odds: "6 de 20" },
  { id: 1, name: "Ola", odds: "4 de 20" },
  { id: 2, name: "Lapa", odds: "4 de 20" },
  { id: 3, name: "Volcán", odds: "3 de 20" },
  { id: 4, name: "Perezoso", odds: "2 de 20" },
  { id: 5, name: "Guaria", odds: "1 de 20" },
] as const;

export const APUESTAS = [5, 10, 25, 50] as const;

export const COMBOS = [
  "Sin premio",
  "Par",
  "Pura vida",
  "Tres iguales",
  "Jackpot",
] as const;

export type Perfil = {
  saldo: number;
  giros: number;
  victorias: number;
  mejorPremio: number;
  racha: number;
  mejorRacha: number;
  reclamado: boolean;
};

export type Giro = {
  primero: number;
  segundo: number;
  tercero: number;
  apuesta: number;
  premio: number;
  saldo: number;
  combo: number;
};

export type Estadisticas = {
  giros: number;
  apostado: number;
  pagado: number;
  jugadores: number;
};

export type Reglas = {
  bienvenida: number;
  minima: number;
  maxima: number;
};

export const REGLAS_LOCAL: Reglas = {
  bienvenida: 200,
  minima: 5,
  maxima: 50,
};

export const PERFIL_VACIO: Perfil = {
  saldo: 0,
  giros: 0,
  victorias: 0,
  mejorPremio: 0,
  racha: 0,
  mejorRacha: 0,
  reclamado: false,
};

export function fichas(valor: number): string {
  return new Intl.NumberFormat("es-CR").format(valor);
}

export function corto(direccion: string): string {
  if (direccion.length < 12) return direccion;
  return `${direccion.slice(0, 4)}…${direccion.slice(-4)}`;
}

export function nombreCombo(combo: number): string {
  return COMBOS[combo] ?? "Resultado";
}

export function mensajeGiro(giro: Giro): string {
  const nombres = [giro.primero, giro.segundo, giro.tercero]
    .map((id) => SYMBOLS[id]?.name ?? "?")
    .join(" · ");

  if (giro.combo === 4) {
    return `Jackpot. ${nombres}. El contrato pagó ${fichas(giro.premio)} fichas.`;
  }
  if (giro.combo === 2) {
    return `Pura vida: café, ola y lapa. Pagó ${fichas(giro.premio)} fichas.`;
  }
  if (giro.premio > giro.apuesta) {
    return `${nombres}. Ganaste ${fichas(giro.premio)} fichas.`;
  }
  if (giro.premio > 0) {
    return `${nombres}. Recuperaste la apuesta.`;
  }
  return `${nombres}. Esta vez no hubo premio.`;
}

export function tonoGiro(giro: Giro): "good" | "bad" | "neutral" {
  if (giro.premio > giro.apuesta) return "good";
  if (giro.premio === 0) return "bad";
  return "neutral";
}
