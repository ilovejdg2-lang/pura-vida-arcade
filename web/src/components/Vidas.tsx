const VIDAS = [
  {
    tipo: "Instancia",
    titulo: "El arcade",
    vida: "120 días",
    texto: "Giros, fichas apostadas y jugadores. Si quedan 30 días o menos, la siguiente jugada lo extiende.",
  },
  {
    tipo: "Persistente",
    titulo: "Tu perfil",
    vida: "60 días",
    texto: "Saldo, racha y mejor premio. Se alarga solo cuando quedan 14 días o menos, para no pagar renta de más.",
  },
  {
    tipo: "Temporal",
    titulo: "Último giro",
    vida: "2 días",
    texto: "Los tres símbolos y el premio. Después se borra y no vuelve. El saldo no depende de ese recibo.",
  },
] as const;

export function Vidas() {
  return (
    <section className="vidas" aria-label="Cuánto dura cada dato en el contrato">
      {VIDAS.map((item) => (
        <article key={item.tipo}>
          <p className="eyebrow">{item.tipo}</p>
          <h2>{item.titulo}</h2>
          <strong>{item.vida}</strong>
          <p>{item.texto}</p>
        </article>
      ))}
    </section>
  );
}
