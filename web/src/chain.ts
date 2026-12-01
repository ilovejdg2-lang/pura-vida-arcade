import { getNetworkDetails, requestAccess, signTransaction } from "@stellar/freighter-api";
import {
  Address,
  BASE_FEE,
  Contract,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import { CONTRACT_ID, NETWORK_PASSPHRASE, RPC_URL } from "./config";
import {
  PERFIL_VACIO,
  REGLAS_LOCAL,
  type Estadisticas,
  type Giro,
  type Perfil,
  type Reglas,
} from "./game";

const server = new rpc.Server(RPC_URL);

const ERRORES: Record<string, string> = {
  "1": "Esas fichas ya se pidieron con esta dirección.",
  "2": "Primero pide las fichas de bienvenida.",
  "3": "La apuesta tiene que estar entre 5 y 50 fichas.",
  "4": "No te alcanzan las fichas para esa apuesta.",
};

export function textoError(error: unknown): { mensaje: string; detalle: string } {
  const detalle = error instanceof Error ? error.message : String(error);
  const codigo = detalle.match(/Error\(Contract,\s*#(\d+)\)/);
  if (codigo && ERRORES[codigo[1]]) {
    return { mensaje: ERRORES[codigo[1]], detalle };
  }
  const bajo = detalle.toLowerCase();
  if (bajo.includes("not installed") || bajo.includes("freighter")) {
    return {
      mensaje: "Instala Freighter, cámbialo a Testnet y vuelve a conectar.",
      detalle,
    };
  }
  if (bajo.includes("declin") || bajo.includes("reject") || bajo.includes("cancel") || bajo.includes("user")) {
    return { mensaje: "Cancelaste la firma en Freighter.", detalle };
  }
  if (bajo.includes("testnet") || bajo.includes("mainnet")) {
    return { mensaje: detalle, detalle };
  }
  if (bajo.includes("account not found") || bajo.includes("404")) {
    return {
      mensaje: "Esta cuenta no está en Testnet. Pide XLM de prueba y vuelve a intentar.",
      detalle,
    };
  }
  return {
    mensaje: "No se pudo completar. Revisa que Freighter esté en Testnet y que tengas XLM para la comisión.",
    detalle,
  };
}

export async function conectar(): Promise<string> {
  const acceso = await requestAccess();
  if (acceso.error) {
    throw new Error(acceso.error.message);
  }
  const red = await getNetworkDetails();
  if (red.error) {
    throw new Error(red.error.message);
  }
  if (red.networkPassphrase !== NETWORK_PASSPHRASE) {
    throw new Error("Cambia Freighter a Testnet. Este juego no usa Mainnet.");
  }
  return acceso.address;
}

export async function leerEstado(direccion: string): Promise<{
  perfil: Perfil;
  estadisticas: Estadisticas | null;
  reglas: Reglas;
  ultimo: Giro | null;
  tieneCuenta: boolean;
}> {
  const tieneCuenta = await existeCuenta(direccion);
  if (!tieneCuenta || !CONTRACT_ID) {
    return {
      perfil: PERFIL_VACIO,
      estadisticas: null,
      reglas: REGLAS_LOCAL,
      ultimo: null,
      tieneCuenta,
    };
  }

  const quien = new Address(direccion).toScVal();
  const [perfil, estadisticas, reglas, ultimo] = await Promise.all([
    llamar(direccion, "perfil", [quien]),
    llamar(direccion, "estadisticas", []),
    llamar(direccion, "reglas", []),
    llamar(direccion, "ultimo", [quien]),
  ]);

  return {
    perfil: aPerfil(perfil),
    estadisticas: aEstadisticas(estadisticas),
    reglas: aReglas(reglas),
    ultimo: ultimo == null ? null : aGiro(ultimo),
    tieneCuenta: true,
  };
}

export async function pedirFichas(direccion: string): Promise<Perfil> {
  const valor = await enviar(direccion, "reclamar", [new Address(direccion).toScVal()]);
  return aPerfil(valor);
}

export async function jugar(direccion: string, apuesta: number): Promise<Giro> {
  const valor = await enviar(direccion, "girar", [
    new Address(direccion).toScVal(),
    nativeToScVal(BigInt(apuesta), { type: "i128" }),
  ]);
  return aGiro(valor);
}

async function existeCuenta(direccion: string): Promise<boolean> {
  try {
    await server.getAccount(direccion);
    return true;
  } catch {
    return false;
  }
}

async function llamar(direccion: string, metodo: string, args: xdr.ScVal[]): Promise<unknown> {
  exigirContrato();
  const cuenta = await server.getAccount(direccion);
  const tx = new TransactionBuilder(cuenta, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(new Contract(CONTRACT_ID).call(metodo, ...args))
    .setTimeout(60)
    .build();

  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) {
    throw new Error(sim.error);
  }
  if (!sim.result?.retval) {
    throw new Error(`La lectura de ${metodo} no devolvió un valor.`);
  }
  return scValToNative(sim.result.retval);
}

async function enviar(direccion: string, metodo: string, args: xdr.ScVal[]): Promise<unknown> {
  exigirContrato();
  const cuenta = await server.getAccount(direccion);
  const tx = new TransactionBuilder(cuenta, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(new Contract(CONTRACT_ID).call(metodo, ...args))
    .setTimeout(180)
    .build();

  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) {
    throw new Error(sim.error);
  }

  const preparado = rpc.assembleTransaction(tx, sim).build();
  const firmado = await signTransaction(preparado.toXDR(), {
    networkPassphrase: NETWORK_PASSPHRASE,
    address: direccion,
  });
  if (firmado.error) {
    throw new Error(firmado.error.message);
  }

  const enviada = await server.sendTransaction(
    TransactionBuilder.fromXDR(firmado.signedTxXdr, NETWORK_PASSPHRASE),
  );

  if (enviada.status === "ERROR") {
    throw new Error("La red rechazó la transacción.");
  }
  if (enviada.status === "TRY_AGAIN_LATER") {
    throw new Error("La red está ocupada. Intenta de nuevo en unos segundos.");
  }

  const resultado = await esperarResultado(enviada.hash);
  if (!resultado.returnValue) {
    throw new Error("La transacción se confirmó sin devolver el resultado.");
  }
  return scValToNative(resultado.returnValue);
}

async function esperarResultado(hash: string) {
  for (let intento = 0; intento < 30; intento += 1) {
    await esperar(1000);
    const tx = await server.getTransaction(hash);
    if (tx.status === rpc.Api.GetTransactionStatus.SUCCESS) return tx;
    if (tx.status === rpc.Api.GetTransactionStatus.FAILED) {
      throw new Error("La transacción falló en Testnet.");
    }
  }
  throw new Error("Testnet tardó demasiado en confirmar.");
}

function exigirContrato() {
  if (!CONTRACT_ID) {
    throw new Error("Falta la dirección del contrato en Testnet.");
  }
}

function aPerfil(valor: unknown): Perfil {
  const dato = objeto(valor);
  return {
    saldo: numero(dato.saldo),
    giros: numero(dato.giros),
    victorias: numero(dato.victorias),
    mejorPremio: numero(dato.mejor_premio),
    racha: numero(dato.racha),
    mejorRacha: numero(dato.mejor_racha),
    reclamado: Boolean(dato.reclamado),
  };
}

function aGiro(valor: unknown): Giro {
  const dato = objeto(valor);
  return {
    primero: numero(dato.primero),
    segundo: numero(dato.segundo),
    tercero: numero(dato.tercero),
    apuesta: numero(dato.apuesta),
    premio: numero(dato.premio),
    saldo: numero(dato.saldo),
    combo: numero(dato.combo),
  };
}

function aEstadisticas(valor: unknown): Estadisticas {
  const dato = objeto(valor);
  return {
    giros: numero(dato.giros),
    apostado: numero(dato.apostado),
    pagado: numero(dato.pagado),
    jugadores: numero(dato.jugadores),
  };
}

function aReglas(valor: unknown): Reglas {
  const dato = objeto(valor);
  return {
    bienvenida: numero(dato.bienvenida),
    minima: numero(dato.minima),
    maxima: numero(dato.maxima),
  };
}

function objeto(valor: unknown): Record<string, unknown> {
  if (valor && typeof valor === "object") return valor as Record<string, unknown>;
  throw new Error("El contrato devolvió un dato que esta página no reconoce.");
}

function numero(valor: unknown): number {
  if (typeof valor === "number" && Number.isFinite(valor)) return valor;
  if (typeof valor === "bigint") return Number(valor);
  if (typeof valor === "string" && valor.trim() !== "") return Number(valor);
  return 0;
}

function esperar(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
