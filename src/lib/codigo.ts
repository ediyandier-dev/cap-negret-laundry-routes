export const CODIGO_DOMINIO = 'chofer.capnegret.app';
export const emailDeCodigo = (codigo: string) => `${codigo.trim().toLowerCase()}@${CODIGO_DOMINIO}`;
export const esCuentaCodigo = (email: string) => email.endsWith(`@${CODIGO_DOMINIO}`);
export function generarCodigo() { const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; const n = crypto.getRandomValues(new Uint32Array(8)); return Array.from(n, (v) => abc[v % abc.length]).join(''); }
