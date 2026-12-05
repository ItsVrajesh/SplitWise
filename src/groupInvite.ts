import { toQR } from "toqr";

const prefix = "OrbitSplit:Group:1:";
export function groupInviteMatrix(code: string) {
  return toQR(prefix + code.trim().toUpperCase());
}

export function readGroupInvite(value: string): string | null {
  if (!value.startsWith(prefix)) return null;
  const code = value.slice(prefix.length);
  return /^[A-Z0-9-]{1,64}$/.test(code) ? code : null;
}
