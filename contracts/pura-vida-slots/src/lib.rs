//! Pura Vida Slots.
//!
//! El jugador pide fichas, elige una apuesta y gira tres rodillos.
//! Este contrato decide los símbolos, aplica la tabla de premios y
//! guarda tres cosas con vidas distintas:
//!
//! - instancia: las estadísticas de todo el arcade
//! - persistente: el perfil de cada dirección (saldo, racha, premios)
//! - temporal: el recibo del último giro, para poder recargar la página
#![no_std]

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, panic_with_error, Address,
    Env,
};

use premio::{calcular, CARRETE, GUARIA};

mod premio;

/// Un ledger de Testnet cierra en unos 5 segundos: 86_400 / 5 = 17_280.
const DIA: u32 = 17_280;

/// Estadísticas globales. Viven con la instancia del contrato.
/// Si quedan 30 días o menos, el giro las lleva a 120.
/// 120 días caben bajo el máximo de Testnet (180).
const INSTANCIA_UMBRAL: u32 = 30 * DIA;
const INSTANCIA_VIDA: u32 = 120 * DIA;

/// El perfil es persistente: si se archiva, se puede restaurar.
/// Una entrada nueva nace con el mínimo de la red, unos 7 días.
/// Si le quedan 14 días o menos se extiende a 60. Si le queda más,
/// no se vuelve a pagar renta.
const PERFIL_UMBRAL: u32 = 14 * DIA;
const PERFIL_VIDA: u32 = 60 * DIA;

/// El recibo es temporal. Si vence, se borra y no hay cómo restaurarlo.
/// Dos días alcanzan para cerrar la página y volver a ver el resultado.
/// No guardamos el historial de todos los giros.
const RECIBO_VIDA: u32 = 2 * DIA;
const RECIBO_UMBRAL: u32 = RECIBO_VIDA - 1;

const BIENVENIDA: i128 = 200;
const APUESTA_MIN: i128 = 5;
const APUESTA_MAX: i128 = 50;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    YaReclamo = 1,
    SinFichas = 2,
    ApuestaInvalida = 3,
    SaldoInsuficiente = 4,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Premio {
    pub fichas: i128,
    pub combo: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Reglas {
    pub bienvenida: i128,
    pub minima: i128,
    pub maxima: i128,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Perfil {
    pub saldo: i128,
    pub giros: u32,
    pub victorias: u32,
    pub mejor_premio: i128,
    pub racha: u32,
    pub mejor_racha: u32,
    pub reclamado: bool,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Giro {
    pub primero: u32,
    pub segundo: u32,
    pub tercero: u32,
    pub apuesta: i128,
    pub premio: i128,
    pub saldo: i128,
    pub combo: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Estadisticas {
    pub giros: u64,
    pub apostado: i128,
    pub pagado: i128,
    pub jugadores: u32,
}

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Estadisticas,
    Jugador(Address),
    Recibo(Address),
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct GiroHecho {
    #[topic]
    pub jugador: Address,
    pub primero: u32,
    pub segundo: u32,
    pub tercero: u32,
    pub premio: i128,
    pub combo: u32,
}

#[contract]
pub struct PuraVidaSlots;

#[contractimpl]
impl PuraVidaSlots {
    /// 200 fichas, una sola vez por dirección. No son XLM.
    pub fn reclamar(env: Env, jugador: Address) -> Perfil {
        jugador.require_auth();
        if tiene_perfil(&env, &jugador) {
            panic_with_error!(&env, Error::YaReclamo);
        }

        let perfil = Perfil {
            saldo: BIENVENIDA,
            giros: 0,
            victorias: 0,
            mejor_premio: 0,
            racha: 0,
            mejor_racha: 0,
            reclamado: true,
        };
        guardar_perfil(&env, &jugador, &perfil);

        let mut stats = leer_estadisticas(&env);
        stats.jugadores += 1;
        guardar_estadisticas(&env, &stats);
        renovar_instancia(&env);
        perfil
    }

    /// Descuenta la apuesta, gira tres rodillos y paga según la tabla.
    pub fn girar(env: Env, jugador: Address, apuesta: i128) -> Giro {
        jugador.require_auth();

        let mut perfil = leer_perfil(&env, &jugador);
        if let Err(error) = validar_jugada(perfil.reclamado, perfil.saldo, apuesta) {
            panic_with_error!(&env, error);
        }

        let primero = rodar(&env);
        let segundo = rodar(&env);
        let tercero = rodar(&env);
        let (premio, combo) = calcular(primero, segundo, tercero, apuesta);

        aplicar(&mut perfil, apuesta, premio);
        guardar_perfil(&env, &jugador, &perfil);

        let giro = Giro {
            primero,
            segundo,
            tercero,
            apuesta,
            premio,
            saldo: perfil.saldo,
            combo,
        };
        guardar_recibo(&env, &jugador, &giro);

        let mut stats = leer_estadisticas(&env);
        stats.giros += 1;
        stats.apostado += apuesta;
        stats.pagado += premio;
        guardar_estadisticas(&env, &stats);
        renovar_instancia(&env);

        GiroHecho {
            jugador,
            primero,
            segundo,
            tercero,
            premio,
            combo,
        }
        .publish(&env);

        giro
    }

    pub fn saldo(env: Env, jugador: Address) -> i128 {
        leer_perfil(&env, &jugador).saldo
    }

    pub fn perfil(env: Env, jugador: Address) -> Perfil {
        leer_perfil(&env, &jugador)
    }

    /// None si la persona nunca giró, o si el recibo temporal ya venció.
    pub fn ultimo(env: Env, jugador: Address) -> Option<Giro> {
        env.storage().temporary().get(&DataKey::Recibo(jugador))
    }

    pub fn estadisticas(env: Env) -> Estadisticas {
        leer_estadisticas(&env)
    }

    pub fn reglas(env: Env) -> Reglas {
        let _ = env;
        Reglas {
            bienvenida: BIENVENIDA,
            minima: APUESTA_MIN,
            maxima: APUESTA_MAX,
        }
    }

    /// La misma tabla que usa `girar`, sin apostar ni mover fichas.
    pub fn previsualizar(env: Env, a: u32, b: u32, c: u32, apuesta: i128) -> Premio {
        if a > GUARIA || b > GUARIA || c > GUARIA || apuesta <= 0 {
            panic_with_error!(&env, Error::ApuestaInvalida);
        }
        let (fichas, combo) = calcular(a, b, c, apuesta);
        Premio { fichas, combo }
    }
}

pub(crate) fn validar_jugada(reclamado: bool, saldo: i128, apuesta: i128) -> Result<(), Error> {
    if apuesta < APUESTA_MIN || apuesta > APUESTA_MAX {
        return Err(Error::ApuestaInvalida);
    }
    if !reclamado {
        return Err(Error::SinFichas);
    }
    if saldo < apuesta {
        return Err(Error::SaldoInsuficiente);
    }
    Ok(())
}

pub(crate) fn aplicar(perfil: &mut Perfil, apuesta: i128, premio: i128) {
    perfil.saldo = perfil.saldo - apuesta + premio;
    perfil.giros += 1;
    if premio > 0 {
        perfil.victorias += 1;
        perfil.racha += 1;
        if perfil.racha > perfil.mejor_racha {
            perfil.mejor_racha = perfil.racha;
        }
    } else {
        perfil.racha = 0;
    }
    if premio > perfil.mejor_premio {
        perfil.mejor_premio = premio;
    }
}

fn rodar(env: &Env) -> u32 {
    let indice: u64 = env.prng().gen_range(0u64..CARRETE.len() as u64);
    CARRETE[indice as usize]
}

fn tiene_perfil(env: &Env, jugador: &Address) -> bool {
    env.storage()
        .persistent()
        .has(&DataKey::Jugador(jugador.clone()))
}

fn leer_perfil(env: &Env, jugador: &Address) -> Perfil {
    env.storage()
        .persistent()
        .get(&DataKey::Jugador(jugador.clone()))
        .unwrap_or(Perfil {
            saldo: 0,
            giros: 0,
            victorias: 0,
            mejor_premio: 0,
            racha: 0,
            mejor_racha: 0,
            reclamado: false,
        })
}

fn leer_estadisticas(env: &Env) -> Estadisticas {
    env.storage()
        .instance()
        .get(&DataKey::Estadisticas)
        .unwrap_or(Estadisticas {
            giros: 0,
            apostado: 0,
            pagado: 0,
            jugadores: 0,
        })
}

fn guardar_perfil(env: &Env, jugador: &Address, perfil: &Perfil) {
    let llave = DataKey::Jugador(jugador.clone());
    env.storage().persistent().set(&llave, perfil);
    env.storage()
        .persistent()
        .extend_ttl(&llave, PERFIL_UMBRAL, PERFIL_VIDA);
}

fn guardar_recibo(env: &Env, jugador: &Address, giro: &Giro) {
    let llave = DataKey::Recibo(jugador.clone());
    env.storage().temporary().set(&llave, giro);
    env.storage()
        .temporary()
        .extend_ttl(&llave, RECIBO_UMBRAL, RECIBO_VIDA);
}

fn guardar_estadisticas(env: &Env, stats: &Estadisticas) {
    env.storage().instance().set(&DataKey::Estadisticas, stats);
}

fn renovar_instancia(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(INSTANCIA_UMBRAL, INSTANCIA_VIDA);
}

#[cfg(test)]
mod test;
