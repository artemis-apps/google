import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { disconnect, fetchConnection } from '../api/connection.api';

export const CONNECTION_QUERY_KEY = ['google-connection'] as const;

/** The signed-in account's link to Google. */
export function useConnection() {
  return useQuery({
    queryKey: CONNECTION_QUERY_KEY,
    queryFn: ({ signal }) => fetchConnection(signal),
  });
}

export function useDisconnect() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: disconnect,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CONNECTION_QUERY_KEY }),
  });
}
