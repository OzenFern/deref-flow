import { createFileRoute } from "@tanstack/react-router";
import { loginSchema } from "#/schemas/auth.ts";
import { AuthForm } from "#/components/form/auth-form.tsx";
import api, { ApiError } from "#/lib/api.ts";

// TODO: Complete function
const login = async () => {
  return await api("/login");
};

export const Route = createFileRoute("/auth/login")({
  component: () => (
    <main className="mx-auto mt-24 w-full max-w-sm px-4">
      <h1 className="mb-6 text-2xl font-semibold">Log in</h1>
      <AuthForm
        schema={loginSchema}
        action={login}
        submitLabel="Log in"
        passwordAutoComplete="current-password"
        errorMessage={(e) =>
          e instanceof ApiError && e.status === 401
            ? "Wrong email or password"
            : "Something went wrong. Try again."
        }
      />
    </main>
  ),
});
