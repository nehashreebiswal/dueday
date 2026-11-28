import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";
import { callDuedayApi } from "./dueday-api";
import type { ApiReply, DuedayView } from "./dueday-contract";
import { READ_DEFAULTS } from './dueday-queue';

export class DuedayReadError extends Error {
  constructor(public reply: Extract<ApiReply, { ok: false }>) {
    super(reply.message);
    this.name = "DuedayReadError";
  }
}

export function duedayQuery<T = Record<string, unknown>>(view: DuedayView, id?: string) {
  return queryOptions({
    queryKey: ["dueday", "read", view, id ?? null],
    queryFn: async (): Promise<ApiReply<T>> => {
      const reply = await callDuedayApi<T>("read", { view, ...(id === undefined ? {} : { id }) });
      // Throw, rather than replacing a cached good reply with an error object.
      if (!reply.ok) throw new DuedayReadError(reply);
      return reply;
    },
    ...READ_DEFAULTS,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/** This is the local refresh time only, never an invoice date or an API business value. */
export function refreshNote(updatedAt: number) {
  const time = updatedAt ? new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" }).format(updatedAt) + " IST" : "the last successful check";
  return `Showing data from ${time}. Refreshing failed.`;
}

export function useDueday<T = Record<string, unknown>>(view: DuedayView, id?: string, enabled = true) {
  const query = useQuery({ ...duedayQuery<T>(view, id), enabled });
  return { ...query, refreshNote: query.isError && query.data ? refreshNote(query.dataUpdatedAt) : null };
}