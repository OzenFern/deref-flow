import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "./api";
import { publishSession, type SessionUser } from "./session";
import type { LoginInput, RegisterInput } from "#/schemas/auth.ts";

export const login = (values: LoginInput) => api<SessionUser>("/auth/login", "POST", values);

export const register = (values: RegisterInput) =>
  api<SessionUser>("/auth/register", "POST", values);

export const logout = () => api<void>("/auth/logout", "POST");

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
