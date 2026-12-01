use super::*;
use crate::premio::{
    calcular, CAFE, COMBO_JACKPOT, COMBO_NADA, COMBO_PAR, COMBO_PURA_VIDA, COMBO_TRIO, GUARIA,
    LAPA, OLA, PEREZOSO, VOLCAN,
};
use soroban_sdk::{
    testutils::{
        storage::{Instance as _, Persistent as _, Temporary as _},
        Address as _,
    },
    Address, Env,
};

fn assert_error<T>(
    resultado: Result<
        Result<T, soroban_sdk::ConversionError>,
        Result<soroban_sdk::Error, soroban_sdk::InvokeError>,
    >,
    esperado: Error,
) {
    let recibido = match resultado {
        Err(Ok(error)) => Error::try_from(error).ok(),
        Err(Err(invoke)) => Error::try_from(invoke).ok(),
        Ok(_) => None,
    };
    assert_eq!(recibido, Some(esperado));
}

fn cliente(env: &Env) -> (PuraVidaSlotsClient<'_>, Address) {
    env.mock_all_auths();
    let client = PuraVidaSlotsClient::new(env, &env.register(PuraVidaSlots, ()));
    let jugador = Address::generate(env);
    (client, jugador)
}

#[test]
fn la_tabla_paga_lo_que_dice_el_juego() {
    let apuesta = 10;
    let casos = [
        (GUARIA, GUARIA, GUARIA, 20, COMBO_JACKPOT),
        (PEREZOSO, PEREZOSO, PEREZOSO, 12, COMBO_JACKPOT),
        (VOLCAN, VOLCAN, VOLCAN, 8, COMBO_TRIO),
        (LAPA, LAPA, LAPA, 6, COMBO_TRIO),
        (OLA, OLA, OLA, 4, COMBO_TRIO),
        (CAFE, CAFE, CAFE, 3, COMBO_TRIO),
        (CAFE, OLA, LAPA, 5, COMBO_PURA_VIDA),
        (LAPA, CAFE, OLA, 5, COMBO_PURA_VIDA),
        (OLA, LAPA, CAFE, 5, COMBO_PURA_VIDA),
        (GUARIA, GUARIA, CAFE, 5, COMBO_PAR),
        (PEREZOSO, OLA, PEREZOSO, 3, COMBO_PAR),
        (VOLCAN, VOLCAN, LAPA, 2, COMBO_PAR),
        (LAPA, CAFE, LAPA, 1, COMBO_PAR),
        (OLA, OLA, VOLCAN, 1, COMBO_PAR),
        (CAFE, CAFE, VOLCAN, 1, COMBO_PAR),
        (CAFE, VOLCAN, PEREZOSO, 0, COMBO_NADA),
        (GUARIA, PEREZOSO, VOLCAN, 0, COMBO_NADA),
        (OLA, LAPA, VOLCAN, 0, COMBO_NADA),
    ];

    for (a, b, c, mult, combo) in casos {
        let (premio, recibido) = calcular(a, b, c, apuesta);
        assert_eq!(premio, apuesta * mult);
        assert_eq!(recibido, combo);
    }
}

#[test]
fn previsualizar_usa_la_tabla_y_rechaza_basura() {
    let env = Env::default();
    let (client, _) = cliente(&env);

    assert_eq!(
        client.previsualizar(&GUARIA, &GUARIA, &GUARIA, &10),
        Premio {
            fichas: 200,
            combo: COMBO_JACKPOT,
        }
    );
    assert_error(
        client.try_previsualizar(&6, &0, &0, &10),
        Error::ApuestaInvalida,
    );
    assert_error(
        client.try_previsualizar(&0, &0, &0, &0),
        Error::ApuestaInvalida,
    );
}

#[test]
fn las_reglas_publicas_coinciden_con_el_juego() {
    let env = Env::default();
    let (client, _) = cliente(&env);
    let reglas = client.reglas();
    assert_eq!(reglas.bienvenida, 200);
    assert_eq!(reglas.minima, 5);
    assert_eq!(reglas.maxima, 50);
}

#[test]
fn reclamar_da_doscientas_fichas_una_sola_vez() {
    let env = Env::default();
    let (client, jugador) = cliente(&env);

    assert_eq!(client.saldo(&jugador), 0);
    assert!(!client.perfil(&jugador).reclamado);

    let perfil = client.reclamar(&jugador);
    assert_eq!(perfil.saldo, 200);
    assert!(perfil.reclamado);
    assert_eq!(client.saldo(&jugador), 200);
    assert_eq!(client.estadisticas().jugadores, 1);

    assert_error(client.try_reclamar(&jugador), Error::YaReclamo);
    assert_eq!(client.saldo(&jugador), 200);
    assert_eq!(client.estadisticas().jugadores, 1);
}

#[test]
fn no_se_puede_girar_sin_fichas() {
    let env = Env::default();
    let (client, jugador) = cliente(&env);

    assert_error(client.try_girar(&jugador, &10), Error::SinFichas);
    assert_eq!(client.ultimo(&jugador), None);
    assert_eq!(client.estadisticas().giros, 0);
}

#[test]
fn una_apuesta_fuera_de_rango_no_toca_el_saldo() {
    let env = Env::default();
    let (client, jugador) = cliente(&env);
    client.reclamar(&jugador);

    for apuesta in [4, 51, 0, -10, 200] {
        assert_error(client.try_girar(&jugador, &apuesta), Error::ApuestaInvalida);
    }
    assert_eq!(client.saldo(&jugador), 200);
    assert_eq!(client.perfil(&jugador).giros, 0);
}

#[test]
fn validar_jugada_cubre_saldo_rango_y_reclamo() {
    assert_eq!(validar_jugada(true, 200, 10), Ok(()));
    assert_eq!(validar_jugada(true, 200, 4), Err(Error::ApuestaInvalida));
    assert_eq!(validar_jugada(true, 200, 51), Err(Error::ApuestaInvalida));
    assert_eq!(validar_jugada(false, 200, 10), Err(Error::SinFichas));
    assert_eq!(validar_jugada(true, 9, 10), Err(Error::SaldoInsuficiente));
}

#[test]
fn la_racha_sube_con_premio_y_se_corta_en_cero() {
    let mut perfil = Perfil {
        saldo: 100,
        giros: 0,
        victorias: 0,
        mejor_premio: 0,
        racha: 0,
        mejor_racha: 0,
        reclamado: true,
    };

    aplicar(&mut perfil, 10, 10);
    assert_eq!(perfil.saldo, 100);
    assert_eq!(perfil.racha, 1);
    assert_eq!(perfil.victorias, 1);

    aplicar(&mut perfil, 10, 50);
    assert_eq!(perfil.saldo, 140);
    assert_eq!(perfil.racha, 2);
    assert_eq!(perfil.mejor_racha, 2);
    assert_eq!(perfil.mejor_premio, 50);

    aplicar(&mut perfil, 10, 0);
    assert_eq!(perfil.saldo, 130);
    assert_eq!(perfil.racha, 0);
    assert_eq!(perfil.mejor_racha, 2);
    assert_eq!(perfil.mejor_premio, 50);
    assert_eq!(perfil.victorias, 2);
    assert_eq!(perfil.giros, 3);
}

#[test]
fn girar_paga_exactamente_la_tabla_y_guarda_el_recibo() {
    let env = Env::default();
    let (client, jugador) = cliente(&env);
    client.reclamar(&jugador);

    let mut saldo = 200;
    for _ in 0..25 {
        let apuesta = 5;
        let giro = client.girar(&jugador, &apuesta);
        let (premio, combo) = calcular(giro.primero, giro.segundo, giro.tercero, apuesta);
        assert_eq!(giro.premio, premio);
        assert_eq!(giro.combo, combo);
        assert!(giro.primero <= GUARIA);
        assert!(giro.segundo <= GUARIA);
        assert!(giro.tercero <= GUARIA);
        saldo = saldo - apuesta + premio;
        assert_eq!(giro.saldo, saldo);
        assert_eq!(client.saldo(&jugador), saldo);

        let guardado = client.ultimo(&jugador).unwrap();
        assert_eq!(guardado, giro);
    }

    let perfil = client.perfil(&jugador);
    assert_eq!(perfil.giros, 25);
    assert_eq!(perfil.saldo, saldo);
    assert!(perfil.victorias <= perfil.giros);
    assert!(perfil.racha <= perfil.mejor_racha);

    let stats = client.estadisticas();
    assert_eq!(stats.giros, 25);
    assert_eq!(stats.apostado, 125);
    assert_eq!(stats.pagado, saldo - 200 + 125);
    assert_eq!(stats.jugadores, 1);
}

#[test]
fn dos_direcciones_no_comparten_fichas() {
    let env = Env::default();
    env.mock_all_auths();
    let client = PuraVidaSlotsClient::new(&env, &env.register(PuraVidaSlots, ()));
    let ana = Address::generate(&env);
    let luis = Address::generate(&env);

    client.reclamar(&ana);
    let giro = client.girar(&ana, &50);
    client.reclamar(&luis);

    assert_eq!(client.saldo(&luis), 200);
    assert_eq!(client.perfil(&luis).giros, 0);
    assert_eq!(client.ultimo(&luis), None);
    assert_eq!(client.saldo(&ana), giro.saldo);
    assert_eq!(client.estadisticas().jugadores, 2);
    assert_eq!(client.estadisticas().giros, 1);
}

#[test]
fn el_recibo_temporal_dura_menos_que_el_perfil() {
    let env = Env::default();
    let (client, jugador) = cliente(&env);
    client.reclamar(&jugador);
    client.girar(&jugador, &10);

    let (perfil_ttl, recibo_ttl, instancia_ttl) = env.as_contract(&client.address, || {
        let perfil_ttl = env
            .storage()
            .persistent()
            .get_ttl(&DataKey::Jugador(jugador.clone()));
        let recibo_ttl = env
            .storage()
            .temporary()
            .get_ttl(&DataKey::Recibo(jugador.clone()));
        let instancia_ttl = env.storage().instance().get_ttl();
        (perfil_ttl, recibo_ttl, instancia_ttl)
    });

    assert!(
        recibo_ttl < perfil_ttl,
        "recibo {recibo_ttl} perfil {perfil_ttl}"
    );
    assert!(recibo_ttl <= RECIBO_VIDA);
    assert!(recibo_ttl > DIA);
    assert!(perfil_ttl > 50 * DIA);
    assert!(perfil_ttl <= PERFIL_VIDA);
    assert!(instancia_ttl > 100 * DIA);
    assert!(instancia_ttl <= INSTANCIA_VIDA);
}
