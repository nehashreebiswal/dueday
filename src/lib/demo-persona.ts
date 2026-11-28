/** Demo sign-in: the chosen presenter lives in sessionStorage; the server re-checks the exact name. */
export type Persona = { name: "Ramesh Kulkarni" | "Priya"; role: "owner" | "accounts" };
export const PERSONAS: readonly Persona[] = [
  { name: "Ramesh Kulkarni", role: "owner" },
  { name: "Priya", role: "accounts" },
];
const KEY = "dueday.persona";

export function getPersona(): Persona | null {
  if (typeof window === "undefined") return null;
  try {
    const value = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null") as { name?: unknown } | null;
    return PERSONAS.find((p) => p.name === value?.name) ?? null;
  } catch {
    return null;
  }
}
export function setPersona(persona: Persona) { window.sessionStorage.setItem(KEY, JSON.stringify(persona)); }
export function clearPersona() { window.sessionStorage.removeItem(KEY); }
