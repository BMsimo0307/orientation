/** Programs data hooks. */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { programsApi, type ProgramResponse, type ProgramSearchParams } from "@/lib/api";

export function usePrograms(params: ProgramSearchParams = {}) {
  return useQuery({
    queryKey: ["programs", params],
    queryFn: () => programsApi.search(params),
    staleTime: 5 * 60 * 1000,
  });
}

export function useProgram(id: number) {
  return useQuery({
    queryKey: ["program", id],
    queryFn: () => programsApi.getById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
}

export function useDomains() {
  return useQuery({
    queryKey: ["domains"],
    queryFn: () => programsApi.getDomains(),
    staleTime: 10 * 60 * 1000,
  });
}

export function useLevels() {
  return useQuery({
    queryKey: ["levels"],
    queryFn: () => programsApi.getLevels(),
    staleTime: 10 * 60 * 1000,
  });
}

export function useCities() {
  return useQuery({
    queryKey: ["cities"],
    queryFn: () => programsApi.getCities(),
    staleTime: 10 * 60 * 1000,
  });
}

export function useFavorites() {
  return useQuery({
    queryKey: ["favorites"],
    queryFn: () => programsApi.getFavorites(),
    staleTime: 2 * 60 * 1000,
  });
}

export function useAddFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => programsApi.addFavorite(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      queryClient.invalidateQueries({ queryKey: ["programs"] });
    },
  });
}

export function useRemoveFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => programsApi.removeFavorite(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      queryClient.invalidateQueries({ queryKey: ["programs"] });
    },
  });
}

export function useToggleFavorite(programId: number, isFavorite: boolean) {
  const addFavorite = useAddFavorite();
  const removeFavorite = useRemoveFavorite();

  const toggle = () => {
    if (isFavorite) {
      removeFavorite.mutate(programId);
    } else {
      addFavorite.mutate(programId);
    }
  };

  return {
    toggle,
    isPending: addFavorite.isPending || removeFavorite.isPending,
  };
}