import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, ApiError } from "../api/client";

/**
 * GET one API path with caching, loading, error and pull-to-refresh.
 * `keepPrevious`: while a new path loads (another month, another child) the last answer stays on screen.
 * `poll`: ask again every so many milliseconds (a payment that is still being made).
 */
export function useApi<T>(path: string | null, opts: { keepPrevious?: boolean; poll?: number | false | ((data: T | undefined) => number | false) } = {}) {
  const { poll } = opts;
  const q = useQuery<T, ApiError>({
    queryKey: [path],
    queryFn: () => api<T>(path!),
    enabled: !!path,
    placeholderData: opts.keepPrevious ? keepPreviousData : undefined,
    refetchInterval: typeof poll === "function" ? (query) => poll(query.state.data) : poll || false,
  });
  return { ...q, errorText: q.error?.message ?? null };
}
