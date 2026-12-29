import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import api from "./api";
import type { LoginInput, RegisterInput } from "#/schemas/auth.ts";

type AuthResponse = { user_id: string };

export const login = (values: LoginInput) => api<AuthResponse>("/auth/login", "POST", values);

export const register = (values: RegisterInput) =>
  api<AuthResponse>("/auth/register", "POST", values);

export const logout = () => api<void>("/auth/logout", "POST");

export const useLogout = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: logout,
    onSettled: async () => {
      queryClient.clear();
      await navigate({ to: "/" });
    },
  });
};
