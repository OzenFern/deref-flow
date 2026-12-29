import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useForm, type FieldErrors, type UseFormRegister } from "react-hook-form";
import type { ReactNode } from "react";
import type { z } from "zod";
import { PasswordInput } from "#/components/forms/password-input.tsx";
import { publishSession, type SessionUser } from "#/lib/session.ts";
import { Button } from "#/components/ui/button.tsx";
import { Field, FieldError, FieldGroup, FieldLabel } from "#/components/ui/field.tsx";
import { Input } from "#/components/ui/input.tsx";

type AuthFormValues = {
  email: string;
  password: string;
  confirmPassword?: string;
};

type Props = {
  schema: z.ZodType<AuthFormValues, AuthFormValues>;
  action(this: void, values: AuthFormValues): Promise<SessionUser>;
  submitLabel: string;
  passwordAutoComplete: "current-password" | "new-password";
  errorMessage: (error: Error) => string;
  children?: (form: {
    register: UseFormRegister<AuthFormValues>;
    errors: FieldErrors<AuthFormValues>;
  }) => ReactNode;
};

export const AuthForm = ({
  schema,
  action,
  submitLabel,
  passwordAutoComplete,
  errorMessage,
  children,
}: Props) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AuthFormValues>({
    resolver: zodResolver(schema),
  });
  const mutation = useMutation({
    mutationFn: (values: AuthFormValues) => action(values),
    onSuccess: async (user) => {
      publishSession(user, null);
      queryClient.removeQueries();
      await navigate({ to: "/dashboard" });
    },
  });

  return (
    <form noValidate onSubmit={handleSubmit((values) => mutation.mutate(values))}>
      <FieldGroup>
        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
          <FieldError errors={[errors.email]} />
        </Field>
        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <PasswordInput
            id="password"
            autoComplete={passwordAutoComplete}
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          <FieldError errors={[errors.password]} />
        </Field>
        {children?.({ register, errors })}
        {mutation.error && <FieldError>{errorMessage(mutation.error)}</FieldError>}
        <Button type="submit" disabled={mutation.isPending}>
          {submitLabel}
        </Button>
      </FieldGroup>
    </form>
  );
};
