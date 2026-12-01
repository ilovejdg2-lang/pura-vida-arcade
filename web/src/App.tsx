import { useEffect, useRef, useState } from "react";
import { conectar, jugar, leerEstado, pedirFichas, textoError } from "./chain";
import { Machine } from "./components/Machine";
import { Paytable } from "./components/Paytable";
import { PlayerCard } from "./components/PlayerCard";
import { Vidas } from "./components/Vidas";
import { CONTRACT_ID, EXPLORER_CONTRACT, FRIENDBOT_URL } from "./config";
import {
  APUESTAS,
  mensajeGiro,
  PERFIL_VACIO,
  REGLAS_LOCAL,
  tonoGiro,
  type Estadisticas,
  type Perfil,
  type Reglas,
} from "./game";
import { tono } from "./sound";

export function App() {
  const [direccion, setDireccion] = useState<string | null>(null);
  const [perfil, setPerfil] = useState<Perfil>(PERFIL_VACIO);
  const [stats, setStats] = useState<Estadisticas | null>(null);
  const [reglas, setReglas] = useState<Reglas>(REGLAS_LOCAL);
  const [apuesta, setApuesta] = useState<number>(10);
  const [rodillos, setRodillos] = useState<[number, number, number]>([0, 1, 5]);
  const [girando, setGirando] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [mensaje, setMensaje] = useState("Conecta Freighter en Testnet para jugar.");
  const [tonoResultado, setTonoResultado] = useState<"good" | "bad" | "neutral">("neutral");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detalle, setDetalle] = useState<string | null>(null);
  const [tieneCuenta, setTieneCuenta] = useState(true);
  const [sonido, setSonido] = useState(false);
  const [jackpot, setJackpot] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const guardado = localStorage.getItem("pura-vida-sonido");
    setSonido(guardado === "on");
  }, []);

  useEffect(() => {
    if (!perfil.reclamado || apuesta <= perfil.saldo) return;
    const posible = [...APUESTAS].reverse().find((valor) => valor <= perfil.saldo);
    if (posible) setApuesta(posible);
  }, [apuesta, perfil.reclamado, perfil.saldo]);

  function limpiarTimers() {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  }

  function fallar(causa: unknown) {
    const traducido = textoError(causa);
    setError(traducido.mensaje);
    setDetalle(traducido.detalle);
    setGirando([false, false, false]);
    setOcupado(false);
  }

  async function refrescar(addr: string) {
    const estado = await leerEstado(addr);
    setPerfil(estado.perfil);
    setStats(estado.estadisticas);
    setReglas(estado.reglas);
    setTieneCuenta(estado.tieneCuenta);
    if (estado.ultimo) {
      setRodillos([estado.ultimo.primero, estado.ultimo.segundo, estado.ultimo.tercero]);
      setMensaje(mensajeGiro(estado.ultimo));
      setTonoResultado(tonoGiro(estado.ultimo));
      setJackpot(estado.ultimo.combo === 4);
    } else if (!estado.perfil.reclamado) {
      setMensaje("Pide tus fichas. Alcanzan para varias vueltas.");
      setTonoResultado("neutral");
    } else {
      setMensaje("Elige una apuesta y gira.");
      setTonoResultado("neutral");
    }
  }

  async function onConectar() {
    setError(null);
    setDetalle(null);
    setOcupado(true);
    try {
      const addr = await conectar();
      setDireccion(addr);
      await refrescar(addr);
    } catch (causa) {
      fallar(causa);
      return;
    }
    setOcupado(false);
  }

  function onSalir() {
    limpiarTimers();
    setDireccion(null);
    setPerfil(PERFIL_VACIO);
    setStats(null);
    setTieneCuenta(true);
    setMensaje("Conecta Freighter en Testnet para jugar.");
    setTonoResultado("neutral");
    setJackpot(false);
    setGirando([false, false, false]);
  }

  async function onReclamar() {
    if (!direccion) return;
    setError(null);
    setDetalle(null);
    setOcupado(true);
    setMensaje("Firma en la wallet para recibir las fichas.");
    try {
      const nuevo = await pedirFichas(direccion);
      setPerfil(nuevo);
      setMensaje("Listo. Ya puedes girar.");
      setTonoResultado("good");
      await refrescar(direccion);
    } catch (causa) {
      fallar(causa);
      return;
    }
    setOcupado(false);
  }

  async function onGirar() {
    if (!direccion) return;
    limpiarTimers();
    setError(null);
    setDetalle(null);
    setJackpot(false);
    setOcupado(true);
    setGirando([true, true, true]);
    setTonoResultado("neutral");
    setMensaje("Firma en la wallet. El contrato va a decidir los tres símbolos.");
    try {
      const giro = await jugar(direccion, apuesta);
      setMensaje("El contrato ya giró. Revelando los rodillos…");
      const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const esperas = reducir ? [0, 0, 0] : [650, 1200, 1800];
      const simbolos: [number, number, number] = [giro.primero, giro.segundo, giro.tercero];
      esperas.forEach((espera, indice) => {
        const id = window.setTimeout(() => {
          setGirando((prev) => {
            const next: [boolean, boolean, boolean] = [...prev];
            next[indice] = false;
            return next;
          });
          setRodillos((prev) => {
            const next: [number, number, number] = [...prev];
            next[indice] = simbolos[indice];
            return next;
          });
          if (sonido) tono([494, 587, 698][indice]);
        }, espera);
        timers.current.push(id);
      });
      const cierre = window.setTimeout(() => {
        setPerfil((prev) => ({
          ...prev,
          saldo: giro.saldo,
          giros: prev.giros + 1,
          victorias: giro.premio > 0 ? prev.victorias + 1 : prev.victorias,
          mejorPremio: Math.max(prev.mejorPremio, giro.premio),
          racha: giro.premio > 0 ? prev.racha + 1 : 0,
          mejorRacha:
            giro.premio > 0 ? Math.max(prev.mejorRacha, prev.racha + 1) : prev.mejorRacha,
        }));
        setMensaje(mensajeGiro(giro));
        setTonoResultado(tonoGiro(giro));
        setJackpot(giro.combo === 4 || giro.combo === 2);
        setOcupado(false);
        if (sonido && giro.premio > giro.apuesta) tono(880, 0.18);
        void refrescar(direccion).catch(() => {
          /* El giro ya se aplicó. Si la lectura falla, el saldo local sigue en pantalla. */
        });
      }, reducir ? 40 : 2000);
      timers.current.push(cierre);
    } catch (causa) {
      fallar(causa);
    }
  }

  function onSonido() {
    setSonido((prev) => {
      const next = !prev;
      localStorage.setItem("pura-vida-sonido", next ? "on" : "off");
      if (next) tono(660, 0.08);
      return next;
    });
  }

  return (
    <div className="page">
      <header className="top">
        <div>
          <p className="eyebrow">Arcade en Stellar Testnet</p>
          <h1>
            Pura Vida <em>Slots</em>
          </h1>
          <p className="lede">
            Tres rodillos, una apuesta y un contrato que decide el premio. Las fichas no son XLM.
          </p>
        </div>
        <div className="header-actions">
          {direccion ? (
            <>
              <span className="pill">Testnet</span>
              <button className="ghost" type="button" onClick={onSalir}>
                Salir
              </button>
            </>
          ) : (
            <>
              <a className="ghost" href="https://www.freighter.app/" target="_blank" rel="noreferrer">
                Instalar Freighter
              </a>
              <button className="primary" type="button" onClick={() => void onConectar()} disabled={ocupado}>
                {ocupado ? "Conectando…" : "Conectar Freighter"}
              </button>
            </>
          )}
        </div>
      </header>

      {!CONTRACT_ID ? (
        <div className="banner">Esta copia todavía no tiene la dirección del contrato en Testnet.</div>
      ) : null}

      {direccion && !tieneCuenta ? (
        <div className="banner">
          <span>Tu cuenta no está en Testnet. El XLM de prueba solo paga la comisión del giro.</span>
          <a className="primary" href={`${FRIENDBOT_URL}?addr=${direccion}`} target="_blank" rel="noreferrer">
            Pedir XLM
          </a>
        </div>
      ) : null}

      {error ? (
        <div className="error-box" role="alert">
          <span>{error}</span>
          {detalle ? (
            <details>
              <summary>Detalle</summary>
              <p>{detalle}</p>
            </details>
          ) : null}
        </div>
      ) : null}

      <main className="layout">
        <Paytable />
        <Machine
          conectado={Boolean(direccion)}
          reclamado={perfil.reclamado}
          saldo={perfil.saldo}
          apuesta={apuesta}
          rodillos={rodillos}
          girando={girando}
          mensaje={mensaje}
          tono={tonoResultado}
          jackpot={jackpot}
          ocupado={ocupado}
          sonido={sonido}
          onApuesta={setApuesta}
          onGirar={() => void onGirar()}
          onSonido={onSonido}
        />
        <PlayerCard
          direccion={direccion}
          perfil={perfil}
          reglas={reglas}
          ocupado={ocupado}
          onReclamar={() => void onReclamar()}
        />
      </main>

      <Vidas />

      <footer className="site-footer">
        <p>
          {stats
            ? `${stats.jugadores} jugadores · ${stats.giros} giros en el arcade`
            : "La lógica del juego vive en el contrato. Esta página solo la muestra."}
        </p>
        {CONTRACT_ID ? (
          <p className="contract-line">
            <code>{CONTRACT_ID}</code>
            <a href={EXPLORER_CONTRACT(CONTRACT_ID)} target="_blank" rel="noreferrer">
              Ver en Stellar Expert
            </a>
          </p>
        ) : null}
      </footer>
    </div>
  );
}
