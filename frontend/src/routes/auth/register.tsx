import { createFileRoute, Link } from "@tanstack/react-router";
import { registerSchema } from "#/schemas/auth.ts";
import { AuthForm } from "#/components/forms/auth-form.tsx";
import { PasswordInput } from "#/components/forms/password-input.tsx";
import { Field, FieldError, FieldLabel } from "#/components/ui/field.tsx";
import { register } from "#/lib/auth.ts";
import { ApiError } from "#/lib/api.ts";

export const Route = createFileRoute("/auth/register")({ component: RegisterPage });

function RegisterPage() {
  return (
    <div className="grid gap-6">
      <div className="grid gap-1 text-center">
        <h1 className="text-2xl font-semibold">Create account</h1>
        <p className="text-sm text-muted-foreground">Start shortening your links</p>
      </div>
      <AuthForm
        schema={registerSchema}
        action={register}
        submitLabel="Register"
        passwordAutoComplete="new-password"
        errorMessage={(e) => {
          if (e instanceof ApiError) {
            if (e.status === 409) return "Email already registered";
            if (e.status === 429) return "Too many attempts. Try again later.";
          }
          return "Something went wrong. Try again.";
        }}
      >
        {({ register: registerField, errors }) => (
          <Field data-invalid={!!errors.confirmPassword}>
            <FieldLabel htmlFor="confirm-password">Confirm password</FieldLabel>
            <PasswordInput
              id="confirm-password"
              autoComplete="new-password"
              aria-invalid={!!errors.confirmPassword}
              {...registerField("confirmPassword")}
            />
            <FieldError errors={[errors.confirmPassword]} />
          </Field>
        )}
      </AuthForm>
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link to="/auth/login" className="text-link font-medium hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
