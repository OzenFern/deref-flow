import { useState, type ReactElement } from "react";
import { Plus } from "lucide-react";
import { LinkForm, type LinkFormValues } from "#/components/forms/link-form.tsx";
import { Button } from "#/components/ui/button.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "#/components/ui/dialog.tsx";
import { FieldError } from "#/components/ui/field.tsx";
import { useCreateLink, useUpdateLink, type Link } from "#/lib/links.ts";
import { ApiError } from "#/lib/api.ts";

const errorMessage = (error: Error) => {
  if (error instanceof ApiError) {
    if (error.status === 400) return error.message;
    if (error.status === 404) return "Link not found";
    if (error.status === 429) return "Too many requests. Try again later.";
  }
  return "Something went wrong. Try again.";
};

type Props = {
  link?: Link;
  trigger?: ReactElement;
};

export const UpsertLinkDialog = ({ link, trigger }: Props) => {
  const [open, setOpen] = useState(false);
  const create = useCreateLink();
  const update = useUpdateLink();
  const mutation = link ? update : create;

  const onSubmit = (values: LinkFormValues) => {
    const options = { onSuccess: () => setOpen(false) };
    if (link) {
      update.mutate({ code: link.code, ...values }, options);
    } else {
      create.mutate(values, options);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          trigger ?? (
            <Button>
              <Plus />
              New link
            </Button>
          )
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{link ? "Edit link" : "New link"}</DialogTitle>
          <DialogDescription>
            {link
              ? "Update the destination or expiry of this short link."
              : "Paste a destination URL to generate a short link."}
          </DialogDescription>
        </DialogHeader>
        <LinkForm
          link={link}
          onSubmit={onSubmit}
          isPending={mutation.isPending}
          submitLabel={link ? "Save changes" : "Create link"}
        />
        {mutation.isError && <FieldError>{errorMessage(mutation.error)}</FieldError>}
      </DialogContent>
    </Dialog>
  );
};
