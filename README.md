# Pura Vida Slots

Tres rodillos con símbolos de Costa Rica. Conectas tu wallet en Testnet, pides fichas y giras. El contrato elige la combinación, paga el premio y guarda la partida.

Las fichas no son XLM. Son el marcador del arcade. El XLM de la cuenta solo paga la comisión de la red.

Este repositorio es de esta tarea. No reutiliza el contrato de la semana pasada.

## Jugar

El juego publicado: se publica en GitHub Pages con este mismo repositorio. El enlace queda en esta sección cuando la página termina de salir.

1. Abre el enlace e instala [Freighter](https://www.freighter.app/) si no lo tienes. Conéctalo en **Testnet**. Si está en Mainnet, la página te lo dice y no juega.
2. Si la cuenta es nueva, pide XLM de prueba. Sin eso la red no acepta la transacción. El botón de la página abre Friendbot.
3. Pide las 200 fichas de bienvenida. Se pueden pedir **una sola vez** por dirección.
4. Elige 5, 10, 25 o 50 fichas.
5. Gira y firma. Los rodillos se detienen en lo que ya decidió el contrato. Si recargas, el saldo y el último giro se leen de la red.

Un giro en el que vuelve la apuesta no cambia el saldo. Un premio mayor lo sube. Si sale 0, pierdes lo apostado y la racha se corta. La racha sube cuando el contrato devuelve fichas.

### Símbolos

Cada rodillo saca un símbolo con estos pesos, sobre 20:

| Símbolo | Peso |
| --- | --- |
| Café | 6 |
| Ola | 4 |
| Lapa | 4 |
| Volcán | 3 |
| Perezoso | 2 |
| Guaria | 1 |

Los tres rodillos son independientes. El sorteo usa el PRNG de Soroban, dentro del contrato. No lo calcula la página.

### Premios

El premio es la apuesta por el multiplicador.

| Combinación | Multiplicador |
| --- | --- |
| 3 guarias | 20 |
| 3 perezosos | 12 |
| 3 volcanes | 8 |
| 3 lapas | 6 |
| 3 olas | 4 |
| 3 cafés | 3 |
| Café, ola y lapa, en cualquier orden | 5 |
| Par de guarias | 5 |
| Par de perezosos | 3 |
| Par de volcanes | 2 |
| Par de cafés, de olas o de lapas | 1, devuelve la apuesta |
| Cualquier otra cosa | 0 |

La tabla también está en el contrato: `previsualizar` la consulta sin mover fichas. `girar` usa la misma función.

## Contrato en Testnet

Dirección: `CA6E2XEDO5O6AZLPLFDI5HRIFY7E3K3FBK3NYY2PORHUR32NVKUGJ5G3`

[Ver el contrato en Stellar Expert](https://stellar.expert/explorer/testnet/contract/CA6E2XEDO5O6AZLPLFDI5HRIFY7E3K3FBK3NYY2PORHUR32NVKUGJ5G3).

Lo probé en Testnet con la cuenta que desplegó el contrato: `reclamar` entregó 200 fichas y `girar` con apuesta 10 devolvió volcán, café y ola, premio 0 y saldo 190. El evento `GiroHecho` quedó en [esa transacción](https://stellar.expert/explorer/testnet/tx/901a3f6d030f310d8ac5ea49b47549c633d0ef1869a718992006d1d46fe2b499).

- Red: Testnet
- RPC: `https://soroban-testnet.stellar.org`

Funciones:

- `reclamar(jugador)` entrega las 200 fichas. Firma el jugador.
- `girar(jugador, apuesta)` gira y paga. Firma el jugador. La apuesta va de 5 a 50.
- `saldo`, `perfil`, `ultimo`, `estadisticas` y `reglas` se leen sin firmar.
- `previsualizar(a, b, c, apuesta)` devuelve el premio de esa combinación.

`ultimo` devuelve vacío si nunca giraste o si el recibo temporal ya venció. El saldo no depende de ese recibo.

## TTL

Un ledger de Testnet cierra en unos 5 segundos. Un día son 17 280 ledgers. En Testnet una entrada no puede vivir más de 180 días (`max_entry_ttl` = 3 110 400). Lo persistente nace con unos 7 días. Lo temporal nace con unos 720 ledgers, cerca de una hora, y si vence se borra: no se puede restaurar. Lo persistente, si se archiva, sí se puede restaurar pagando en una transacción posterior.

Guardé tres cosas distintas porque no duran lo mismo:

1. **Instancia: las estadísticas de todo el arcade** (giros, fichas apostadas, fichas pagadas, jugadores). Viven con el contrato. Si se archivan, nadie juega hasta que alguien pague la restauración. Cada jugada, si a la instancia le quedan 30 días o menos, la extiende a 120. Ciento veinte caben bajo el máximo de 180. Quien está jugando mantiene el arcade vivo.

2. **Persistente: el perfil de cada dirección** (saldo, giros, victorias, mejor premio, racha). Es la partida de esa persona y tiene que sobrevivir a un cierre del navegador. Al crearse nace con el mínimo de la red. Si le quedan 14 días o menos, el giro la lleva a 60. Si todavía le queda más, no se vuelve a pagar renta. Sesenta días alcanzan para volver la semana siguiente sin renovar en cada clic, y no ocupan el tope de la red.

3. **Temporal: el recibo del último giro** (los tres símbolos, la apuesta y el premio). Sirve para que, al recargar la página, se vea el resultado. Al guardarlo se extiende a 2 días. No más: no es el historial, es un comprobante. A los dos días desaparece y no hay cómo restaurarlo. El saldo sigue en el perfil.

La renta de esas extensiones va en la comisión de la transacción que firma el jugador. Por eso el perfil no se extiende si aún tiene margen: no hace falta cobrar de más.

## Correrlo en local

Hace falta Rust estable, el target `wasm32v1-none` y la CLI de Stellar 30, la misma generación que `soroban-sdk` 30.

```bash
cargo test
stellar contract build
```

Las pruebas cubren la tabla de premios, el reclamo único, las apuestas inválidas, que el giro pague exactamente lo que dice la tabla, que dos direcciones no compartan fichas, y que el recibo temporal quede con menos vida que el perfil.

El Wasm queda en `target/wasm32v1-none/release/pura_vida_slots.wasm`.

La página:

```bash
cd web
npm install
npm run dev
```

`web/src/config.ts` tiene la dirección del contrato. Sin ella la página abre, pero no puede jugar.

## Por qué el resultado no se calcula en el navegador

La página pide la firma, espera la transacción y anima los rodillos hasta los símbolos que devolvió `girar`. Si el navegador inventara el resultado, el saldo del contrato y la pantalla podrían no coincidir. La animación es solo la forma de mostrar lo que ya quedó escrito en Testnet.
