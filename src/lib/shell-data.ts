import { queryOptions } from "@tanstack/react-query";
import { getPersona } from "./demo-persona";
import { duedayQuery } from "./use-dueday";

export type Access = { name: string; role: "owner" | "accounts"; can_approve: boolean } | null;

/** Demo sign-in: access comes from the chosen presenter; both demo presenters can approve. */
export const accessQuery = (userId: string) =>
  queryOptions({
    queryKey: ["access", userId],
    queryFn: async (): Promise<Access> => {
      const persona = getPersona();
      return persona ? { name: persona.name, role: persona.role, can_approve: true } : null;
    },
  });

/** Shell figures and waiting_count are top-level fields of the summary read reply. */
export const shellQuery = duedayQuery<{ waiting_count?: number }>("summary");
