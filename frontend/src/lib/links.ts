import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "./api";

type Link = {
  id: string;
  code: string;
  original_url: string;
  is_active: boolean;
  expires_at?: string;
};

type UpdateLink = Omit<Link, "is_active"> & Partial<Pick<Link, "is_active">>;

export const linksQuery = queryOptions({
  queryKey: ["links"],
  queryFn: () => api<Link[]>("/api/v1/links"),
});

export const updateLinksQuery = () => {
  const qc = useQueryClient();

  return useMutation({
    mutationKey: ["updateLinks"],
    mutationFn: ({ code, ...patch }: UpdateLink) => api(`/api/v1/links/${code}`, "PATCH", patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: linksQuery.queryKey }),
  });
};
