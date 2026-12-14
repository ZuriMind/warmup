"use client";

import { CalendarDays, Plus } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";

import { addItem, type ActionResult } from "@/app/(app)/lists/actions";
import { Button } from "@/components/ui/button";
import { FieldError, Input } from "@/components/ui/input";

const initialState: ActionResult = {};

export function AddItemForm({ listId }: { listId: string }) {
  const action = addItem.bind(null, listId);
  const [state, formAction, pending] = useActionState(action, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
      inputRef.current?.focus();
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="rounded-2xl border border-border bg-card p-3 shadow-[0_1px_2px_rgba(23,32,26,0.04)] sm:p-4"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="flex-1">
          <label htmlFor="new-item-body" className="sr-only">
            New item
          </label>
          <Input
            ref={inputRef}
            id="new-item-body"
            name="body"
            placeholder="Add something to do…"
            required
            maxLength={500}
            autoComplete="off"
            className="h-11 border-transparent bg-muted/60 focus-visible:border-ring"
            aria-invalid={state.fieldErrors?.body ? true : undefined}
            aria-describedby={
              state.fieldErrors?.body ? "new-item-error" : undefined
            }
          />
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <label htmlFor="new-item-due" className="sr-only">
              Due date (optional)
            </label>
            <CalendarDays
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            />
            <input
              id="new-item-due"
              name="dueDate"
              type="date"
              className="h-11 w-full rounded-xl border border-border bg-card pl-9 pr-2.5 text-sm text-foreground shadow-xs transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 sm:w-[152px]"
              aria-describedby={
                state.fieldErrors?.dueDate ? "new-item-due-error" : undefined
              }
            />
          </div>
          <Button type="submit" loading={pending} className="h-11 shrink-0">
            <Plus aria-hidden className="h-4 w-4" />
            Add
          </Button>
        </div>
      </div>
      <div className="mt-1.5 space-y-1">
        <FieldError id="new-item-error" errors={state.fieldErrors?.body} />
        <FieldError
          id="new-item-due-error"
          errors={state.fieldErrors?.dueDate}
        />
        {state.error ? (
          <p role="alert" className="text-sm text-danger">
            {state.error}
          </p>
        ) : null}
      </div>
    </form>
  );
}
