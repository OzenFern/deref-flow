import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "#/components/ui/button.tsx";
import { Field, FieldError, FieldGroup, FieldLabel } from "#/components/ui/field.tsx";
import { Input } from "#/components/ui/input.tsx";
import { linkSchema, type LinkFormInput } from "#/schemas/link.ts";
import type { Link } from "#/lib/links.ts";

export type LinkFormValues = {
  url: string;
  expires_at?: string | null;
  is_active?: boolean;
};

const toDateTimeLocal = (iso: string | null): string => {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

type Props = {
  link?: Link;
  onSubmit: (values: LinkFormValues) => void;
  isPending: boolean;
  submitLabel: string;
};

export const LinkForm = ({ link, onSubmit, isPending, submitLabel }: Props) => {
  const initialExpiry = toDateTimeLocal(link?.expires_at ?? null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LinkFormInput>({
    resolver: zodResolver(linkSchema),
    defaultValues: {
      url: link?.original_url ?? "",
      expires_at: initialExpiry,
      is_active: link?.is_active ?? true,
    },
  });

  const submit = (values: LinkFormInput) => {
    let expires_at: string | null | undefined;
    if (values.expires_at === "") {
      expires_at = link?.expires_at ? null : undefined;
    } else if (link && values.expires_at === initialExpiry) {
      expires_at = undefined;
    } else {
      expires_at = new Date(values.expires_at).toISOString();
    }
    onSubmit({
      url: values.url,
      expires_at,
      ...(link ? { is_active: values.is_active } : {}),
    });
  };

  return (
    <form noValidate onSubmit={handleSubmit(submit)}>
      <FieldGroup>
        <Field data-invalid={!!errors.url}>
          <FieldLabel htmlFor="link-url">Destination URL</FieldLabel>
          <Input
            id="link-url"
            type="url"
            placeholder="https://example.com"
            autoComplete="off"
            aria-invalid={!!errors.url}
            {...register("url")}
          />
          <FieldError errors={[errors.url]} />
        </Field>
        <Field data-invalid={!!errors.expires_at}>
          <FieldLabel htmlFor="link-expires">Expires at (optional)</FieldLabel>
          <Input
            id="link-expires"
            type="datetime-local"
            min={toDateTimeLocal(new Date().toISOString())}
            aria-invalid={!!errors.expires_at}
            {...register("expires_at")}
          />
          <FieldError errors={[errors.expires_at]} />
        </Field>
        {link && (
          <Field orientation="horizontal">
            <input
              id="link-active"
              type="checkbox"
              className="mt-0.5 size-4 shrink-0 accent-primary"
              {...register("is_active")}
            />
            <FieldLabel htmlFor="link-active">Link is active</FieldLabel>
          </Field>
        )}
        <Button type="submit" disabled={isPending}>
          {submitLabel}
        </Button>
      </FieldGroup>
    </form>
  );
};
