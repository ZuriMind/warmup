"use client";

import { Plus } from "lucide-react";
import { useActionState } from "react";

import { createList, type ActionResult } from "@/app/(app)/lists/actions";
import { Button } from "@/components/ui/button";
import { FieldError, Input } from "@/components/ui/input";

const initialState: ActionResult = {};

export function CreateListForm() {
  const [state, formAction, pending] = useActionState(createList, initialState);

  return (
    <form action={formAction} className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="flex-1">
          <label htmlFor="new-list-name" className="sr-only">
            New list name
          </label>
          <Input
            id="new-list-name"
            name="name"
            placeholder="What needs its own list?"
            required
            maxLength={120}
            autoComplete="off"
            aria-invalid={state.fieldErrors?.name ? true : undefined}
            aria-describedby={
              state.fieldErrors?.name
                ? "new-list-error"
                : state.error
                  ? "new-list-form-error"
                  : undefined
            }
            className="h-11"
          />
        </div>
        <Button type="submit" loading={pending} className="h-11 shrink-0">
          <Plus aria-hidden className="h-4 w-4" />
          Create list
        </Button>
      </div>
      <FieldError id="new-list-error" errors={state.fieldErrors?.name} />
      {state.error ? (
        <p
          id="new-list-form-error"
          role="alert"
          className="text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
