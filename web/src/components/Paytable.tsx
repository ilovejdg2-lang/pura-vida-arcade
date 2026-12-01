import { SYMBOLS } from "../game";
import { SymbolArt } from "../symbols";

const FILAS = [
  ["3 guarias", "20×", "jackpot"],
  ["3 perezosos", "12×", "jackpot"],
  ["3 volcanes", "8×", ""],
  ["3 lapas", "6×", ""],
  ["3 olas", "4×", ""],
  ["3 cafés", "3×", ""],
  ["Café + ola + lapa", "5×", "pura vida"],
  ["Par de guarias", "5×", ""],
  ["Par de perezosos", "3×", ""],
  ["Par de volcanes", "2×", ""],
  ["Par de café, ola o lapa", "1×", "devuelve la apuesta"],
];

export function Paytable() {
  return (
    <aside className="card paytable">
      <h2>Tabla</h2>
      <p className="hint">Cada rodillo es independiente. El contrato usa estos pesos.</p>
      {FILAS.map(([nombre, pago, nota]) => (
        <div className="pay-row" key={nombre}>
          <span>
            {nombre}
            {nota ? <span className="odds"> · {nota}</span> : null}
          </span>
          <strong>{pago}</strong>
        </div>
      ))}
      <div className="symbols-mini">
        {SYMBOLS.map((simbolo) => (
          <div key={simbolo.id}>
            <SymbolArt id={simbolo.id} />
            <span>
              {simbolo.name}
              <br />
              <span className="odds">{simbolo.odds}</span>
            </span>
          </div>
        ))}
      </div>
    </aside>
  );
}
