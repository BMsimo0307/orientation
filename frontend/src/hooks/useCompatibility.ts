/** Compatibility scoring hooks. */
import { useQuery, useQueries } from "@tanstack/react-query";
import { compatibilityApi, type ComparisonItem } from "@/lib/api";

export function useCompatibility(programId: number) {
  return useQuery({
    queryKey: ["compatibility", programId],
    queryFn: () => compatibilityApi.getProgram(programId),
    enabled: !!programId,
    staleTime: 5 * 60 * 1000,
  });
}

export function useBatchCompatibility(programIds: number[]) {
  return useQuery({
    queryKey: ["compatibility", "batch", programIds],
    queryFn: () => compatibilityApi.getBatch(programIds),
    enabled: programIds.length > 0,
    staleTime: 5 * 60 * 1000,
  });
}

export function useTopRecommendations(limit = 10) {
  return useQuery({
    queryKey: ["compatibility", "recommendations", limit],
    queryFn: () => compatibilityApi.getTopRecommendations(limit),
    staleTime: 5 * 60 * 1000,
  });
}

export function useComparison(programIds: number[]) {
  return useQuery<ComparisonItem[]>({
    queryKey: ["comparison", programIds],
    queryFn: async (): Promise<ComparisonItem[]> => {
      const params = new URLSearchParams();
      params.set("program_ids", programIds.join(","));
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"}/users/compare?${params}`);
      return res.json();
    },
    enabled: programIds.length > 0,
    staleTime: 2 * 60 * 1000,
  });
}