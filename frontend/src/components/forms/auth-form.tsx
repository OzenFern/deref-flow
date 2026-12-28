import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Button } from "#/components/ui/button.tsx";
import { Field, FieldError, FieldGroup, FieldLabel } from "#/components/ui/field.tsx";
import { Input } from "#/components/ui/input.tsx";
import type { LoginInput } from "#/schemas/auth.ts";

type Props = {
  schema: z.ZodType<LoginInput, LoginInput>;
  action: (values: LoginInput) => Promise<unknown>;
  submitLabel: string;
  passwordAutoComplete: "current-password" | "new-password";
  errorMessage: (error: Error) => string;
};

export const AuthForm = ({
  schema,
  action,
  submitLabel,
  passwordAutoComplete,
  errorMessage,
}: Props) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });
  const mutation = useMutation({
    mutationFn: action,
    onSuccess: async () => {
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
          <Input
            id="password"
            type="password"
            autoComplete={passwordAutoComplete}
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          <FieldError errors={[errors.password]} />
        </Field>
        {mutation.error && <FieldError>{errorMessage(mutation.error)}</FieldError>}
        <Button type="submit" disabled={mutation.isPending}>
          {submitLabel}
        </Button>
      </FieldGroup>
    </form>
  );
};
