import { APUESTAS, fichas } from "../game";
import { SymbolArt } from "../symbols";

type Props = {
  conectado: boolean;
  reclamado: boolean;
  saldo: number;
  apuesta: number;
  rodillos: [number, number, number];
  girando: [boolean, boolean, boolean];
  mensaje: string;
  tono: "good" | "bad" | "neutral";
  jackpot: boolean;
  ocupado: boolean;
  sonido: boolean;
  onApuesta: (valor: number) => void;
  onGirar: () => void;
  onSonido: () => void;
};

export function Machine({
  conectado,
  reclamado,
  saldo,
  apuesta,
  rodillos,
  girando,
  mensaje,
  tono,
  jackpot,
  ocupado,
  sonido,
  onApuesta,
  onGirar,
  onSonido,
}: Props) {
  const puedeGirar = conectado && reclamado && saldo >= apuesta && !ocupado;

  return (
    <section className={`cabinet machine ${jackpot ? "is-jackpot" : ""}`}>
      <div className="face">
        <h2 className="marquee">Pura vida</h2>
        <div className="bulbs" aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} />
          ))}
        </div>
        <div className="reels" aria-label="Rodillos">
          {rodillos.map((simbolo, indice) => (
            <div
              className={`reel ${girando[indice] ? "is-spinning" : "is-settled"}`}
              key={indice}
            >
              <div className="reel-window">
                {girando[indice] ? (
                  <div className="reel-strip">
                    {[0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5].map((id, celda) => (
                      <div className="reel-cell" key={celda}>
                        <SymbolArt id={id} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="reel-cell">
                    <SymbolArt id={simbolo} />
                    <span>{["Café", "Ola", "Lapa", "Volcán", "Perezoso", "Guaria"][simbolo]}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        <p className={`result ${tono}`} role="status">{mensaje}</p>
        {conectado && reclamado && saldo < 5 ? (
          <p className="steps">
            No quedan fichas para la apuesta mínima. Las de bienvenida se piden una sola vez por dirección.
          </p>
        ) : conectado && reclamado ? (
          <div className="bets" role="group" aria-label="Apuesta">
            {APUESTAS.map((valor) => (
              <button
                key={valor}
                className={`chip ${valor === apuesta ? "is-on" : ""}`}
                disabled={ocupado || valor > saldo}
                onClick={() => onApuesta(valor)}
                aria-pressed={valor === apuesta}
              >
                {valor}
              </button>
            ))}
          </div>
        ) : (
          <ol className="steps">
            <li>Conecta Freighter en Testnet.</li>
            <li>Pide tus fichas de bienvenida. Son una sola vez.</li>
            <li>Elige la apuesta y gira. Los símbolos los decide el contrato.</li>
          </ol>
        )}
        <button className="spin" disabled={!puedeGirar} onClick={onGirar}>
          {ocupado ? "Girando…" : `Girar · ${fichas(apuesta)}`}
        </button>
        <p className="hint" style={{ textAlign: "center", marginTop: 10 }}>
          <button className="text-button" type="button" onClick={onSonido}>
            Sonido {sonido ? "encendido" : "apagado"}
          </button>
        </p>
      </div>
    </section>
  );
}
