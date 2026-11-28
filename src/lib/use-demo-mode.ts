import { useSearch } from '@tanstack/react-router';

export function useDemoMode() {
  return useSearch({ strict: false, select: search => search.live !== 1 });
}