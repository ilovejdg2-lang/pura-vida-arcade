import { EXPLORER_ACCOUNT } from "../config";
import { corto, fichas, type Perfil, type Reglas } from "../game";

type Props = {
  direccion: string | null;
  perfil: Perfil;
  reglas: Reglas;
  ocupado: boolean;
  onReclamar: () => void;
};

export function PlayerCard({ direccion, perfil, reglas, ocupado, onReclamar }: Props) {
  return (
    <aside className="card player">
      <h2>Tus fichas</h2>
        <p className="hint">{direccion ? corto(direccion) : "Sin Freighter"}</p>
      <p className="balance">{fichas(perfil.saldo)}</p>
      <div className="stat"><span>Racha</span><strong>{perfil.racha}</strong></div>
      <div className="stat"><span>Mejor racha</span><strong>{perfil.mejorRacha}</strong></div>
      <div className="stat"><span>Mejor premio</span><strong>{fichas(perfil.mejorPremio)}</strong></div>
      <div className="stat"><span>Giros</span><strong>{perfil.giros}</strong></div>
      <div className="stat"><span>Victorias</span><strong>{perfil.victorias}</strong></div>
      {direccion && !perfil.reclamado ? (
        <button className="primary claim" type="button" disabled={ocupado} onClick={onReclamar}>
          Pedir {fichas(reglas.bienvenida)} fichas
        </button>
      ) : null}
      {direccion ? (
        <p className="hint" style={{ marginTop: 12 }}>
          <a href={EXPLORER_ACCOUNT(direccion)} target="_blank" rel="noreferrer">
            Ver la cuenta
          </a>
        </p>
      ) : (
        <p className="hint" style={{ marginTop: 12 }}>
          Las fichas viven en el contrato, no en tu saldo de XLM.
        </p>
      )}
    </aside>
  );
}
