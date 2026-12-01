//! Tabla de premios de Pura Vida Slots.
//!
//! No toca el storage ni la red: dado tres símbolos y una apuesta,
//! dice cuántas fichas se pagan y qué combinación fue.
//! Así las pruebas pueden recorrer la tabla sin girar el PRNG.

pub(crate) const CAFE: u32 = 0;
pub(crate) const OLA: u32 = 1;
pub(crate) const LAPA: u32 = 2;
pub(crate) const VOLCAN: u32 = 3;
pub(crate) const PEREZOSO: u32 = 4;
pub(crate) const GUARIA: u32 = 5;

pub(crate) const COMBO_NADA: u32 = 0;
pub(crate) const COMBO_PAR: u32 = 1;
pub(crate) const COMBO_PURA_VIDA: u32 = 2;
pub(crate) const COMBO_TRIO: u32 = 3;
pub(crate) const COMBO_JACKPOT: u32 = 4;

/// Pesos de cada símbolo en un rodillo, sobre 20.
/// Café 6, ola 4, lapa 4, volcán 3, perezoso 2, guaria 1.
pub(crate) const CARRETE: [u32; 20] = [
    CAFE, CAFE, CAFE, CAFE, CAFE, CAFE, OLA, OLA, OLA, OLA, LAPA, LAPA, LAPA, LAPA, VOLCAN, VOLCAN,
    VOLCAN, PEREZOSO, PEREZOSO, GUARIA,
];

pub(crate) fn calcular(a: u32, b: u32, c: u32, apuesta: i128) -> (i128, u32) {
    if a == b && b == c {
        let (mult, combo) = match a {
            GUARIA => (20, COMBO_JACKPOT),
            PEREZOSO => (12, COMBO_JACKPOT),
            VOLCAN => (8, COMBO_TRIO),
            LAPA => (6, COMBO_TRIO),
            OLA => (4, COMBO_TRIO),
            CAFE => (3, COMBO_TRIO),
            _ => (0, COMBO_NADA),
        };
        return (apuesta * mult, combo);
    }

    // Café, ola y lapa, uno de cada uno, en cualquier orden.
    // No uso sort: el target wasm32v1-none no lo trae en arreglos.
    if es_pura_vida(a, b, c) {
        return (apuesta * 5, COMBO_PURA_VIDA);
    }

    let par = if a == b || a == c {
        a
    } else if b == c {
        b
    } else {
        u32::MAX
    };

    if par != u32::MAX {
        let mult = match par {
            GUARIA => 5,
            PEREZOSO => 3,
            VOLCAN => 2,
            LAPA | OLA | CAFE => 1,
            _ => 0,
        };
        if mult > 0 {
            return (apuesta * mult, COMBO_PAR);
        }
    }

    (0, COMBO_NADA)
}

fn es_pura_vida(a: u32, b: u32, c: u32) -> bool {
    let mut cafe = false;
    let mut ola = false;
    let mut lapa = false;
    for simbolo in [a, b, c] {
        match simbolo {
            CAFE => cafe = true,
            OLA => ola = true,
            LAPA => lapa = true,
            _ => return false,
        }
    }
    cafe && ola && lapa
}
