import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "./api";
import { publishSession, type SessionUser } from "./session";
import type { LoginInput, RegisterInput } from "#/schemas/auth.ts";

export const login = (values: LoginInput) => api<SessionUser>("/api/v1/auth/login", "POST", values);

export const register = (values: RegisterInput) =>
  api<SessionUser>("/api/v1/auth/register", "POST", values);

export const logout = () => api<void>("/api/v1/auth/logout", "POST");

export const useLogout = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      publishSession(null, null);
      queryClient.clear();
      window.location.assign("/");
    },
  });
};
