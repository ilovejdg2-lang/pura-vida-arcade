// Contrato desplegado en Testnet. La página lee y firma contra esta dirección.
export const CONTRACT_ID = "CA6E2XEDO5O6AZLPLFDI5HRIFY7E3K3FBK3NYY2PORHUR32NVKUGJ5G3";

export const RPC_URL = "https://soroban-testnet.stellar.org";
export const NETWORK_PASSPHRASE = "Test SDF Network ; September 2015";
export const FRIENDBOT_URL = "https://friendbot.stellar.org";

export const EXPLORER_CONTRACT = (id: string) =>
  `https://stellar.expert/explorer/testnet/contract/${id}`;

export const EXPLORER_ACCOUNT = (id: string) =>
  `https://stellar.expert/explorer/testnet/account/${id}`;
