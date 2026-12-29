import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "./api";

export type Link = {
  id: string;
  code: string;
  original_url: string;
  is_active: boolean;
  expires_at: string | null;
};

export type CreateLinkInput = Partial<Pick<Link, "expires_at">> & {
  url: string;
};

export type UpdateLinkInput = Partial<CreateLinkInput & Pick<Link, "is_active">>;

const API_ORIGIN =
  (import.meta.env.VITE_API_ORIGIN as string | undefined) ?? window.location.origin;

export const shortUrl = (code: string) => `${API_ORIGIN}/${code}`;

export const linksQuery = queryOptions({
  queryKey: ["links"],
  queryFn: () => api<Link[]>("/api/v1/links"),
  staleTime: 60_000,
});

export const linkQuery = (code: string) =>
  queryOptions({
    queryKey: ["links", code],
    queryFn: () => api<Link>(`/api/v1/links/${code}`),
  });

const useInvalidateLinks = () => {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["links"] });
};

export const useCreateLink = () => {
  const invalidate = useInvalidateLinks();
  return useMutation({
    mutationFn: (input: CreateLinkInput) => api<Link>("/api/v1/links", "POST", input),
    onSuccess: invalidate,
  });
};

export const useUpdateLink = () => {
  const invalidate = useInvalidateLinks();
  return useMutation({
    mutationFn: ({ code, ...patch }: UpdateLinkInput & { code: string }) =>
      api<Link>(`/api/v1/links/${code}`, "PATCH", patch),
    onSuccess: invalidate,
  });
};

export const useDeleteLink = () => {
  const invalidate = useInvalidateLinks();
  return useMutation({
    mutationFn: (code: string) => api<void>(`/api/v1/links/${code}`, "DELETE"),
    onSuccess: invalidate,
  });
};
