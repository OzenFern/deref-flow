import { createFileRoute, Link } from "@tanstack/react-router";
import { loginSchema } from "#/schemas/auth.ts";
import { AuthForm } from "#/components/forms/auth-form.tsx";
import { login } from "#/lib/auth.ts";
import { ApiError } from "#/lib/api.ts";

export const Route = createFileRoute("/auth/login")({ component: LoginPage });

function LoginPage() {
  return (
    <div className="grid gap-6">
      <div className="grid gap-1 text-center">
        <h1 className="text-2xl font-semibold">Log in</h1>
        <p className="text-sm text-muted-foreground">Welcome back to DerefFlow</p>
      </div>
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
      <p className="text-center text-sm text-muted-foreground">
        No account?{" "}
        <Link to="/auth/register" className="text-link font-medium hover:underline">
          Register
        </Link>
      </p>
    </div>
  );
}
