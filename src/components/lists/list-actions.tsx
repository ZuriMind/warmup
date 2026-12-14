"use client";

import {
  MoreHorizontal,
  Pencil,
  Share2,
  Trash2,
  UserMinus,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";

import {
  deleteList,
  removeShare,
  renameList,
  shareList,
  type ActionResult,
} from "@/app/(app)/lists/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FieldError, Input, Label } from "@/components/ui/input";

const initialState: ActionResult = {};

export function ListActions({
  listId,
  listName,
  shares,
}: {
  listId: string;
  listName: string;
  shares: { email: string }[];
}) {
  const [renameOpen, setRenameOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" aria-label="List actions">
            <MoreHorizontal aria-hidden className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setRenameOpen(true)}>
            <Pencil aria-hidden className="h-4 w-4" />
            Rename list
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setShareOpen(true)}>
            <Share2 aria-hidden className="h-4 w-4" />
            Share list
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => setDeleteOpen(true)}
            className="text-danger focus:text-danger"
          >
            <Trash2 aria-hidden className="h-4 w-4" />
            Delete list
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <RenameDialog
        listId={listId}
        listName={listName}
        open={renameOpen}
        onOpenChange={setRenameOpen}
      />
      <ShareDialog
        listId={listId}
        open={shareOpen}
        onOpenChange={setShareOpen}
        shares={shares}
      />
      <DeleteDialog
        listId={listId}
        listName={listName}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />
    </>
  );
}

function RenameDialog({
  listId,
  listName,
  open,
  onOpenChange,
}: {
  listId: string;
  listName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const action = renameList.bind(null, listId);
  const [state, formAction, pending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.success) {
      toast.success(state.success);
      onOpenChange(false);
    }
  }, [state, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename list</DialogTitle>
          <DialogDescription>
            Give this list a name that tells you what it&apos;s for.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-3" noValidate>
          <div className="space-y-2">
            <Label htmlFor="rename-list">List name</Label>
            <Input
              id="rename-list"
              name="name"
              defaultValue={listName}
              required
              maxLength={120}
              autoFocus
              aria-invalid={state.fieldErrors?.name ? true : undefined}
              aria-describedby={
                state.fieldErrors?.name ? "rename-error" : undefined
              }
            />
            <FieldError id="rename-error" errors={state.fieldErrors?.name} />
          </div>
          {state.error ? (
            <p role="alert" className="text-sm text-danger">
              {state.error}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" loading={pending}>
              Save name
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ShareDialog({
  listId,
  open,
  onOpenChange,
  shares,
}: {
  listId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shares: { email: string }[];
}) {
  const action = shareList.bind(null, listId);
  const [state, formAction, pending] = useActionState(action, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [removing, startTransition] = useTransition();

  useEffect(() => {
    if (state.success) {
      toast.success(state.success);
      formRef.current?.reset();
      inputRef.current?.focus();
    }
  }, [state]);

  function handleRemove(email: string) {
    startTransition(async () => {
      await removeShare(listId, email);
      toast.success(`${email} no longer has access.`);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Share this list</DialogTitle>
          <DialogDescription>
            Anyone with this email can add and check off items. Only you can
            rename, delete or share the list.
          </DialogDescription>
        </DialogHeader>

        <form
          ref={formRef}
          action={formAction}
          className="space-y-2"
          noValidate
        >
          <Label htmlFor="share-email">Email address</Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              ref={inputRef}
              id="share-email"
              name="email"
              type="email"
              inputMode="email"
              placeholder="colleague@example.com"
              required
              aria-invalid={state.fieldErrors?.email ? true : undefined}
              aria-describedby={
                state.fieldErrors?.email ? "share-error" : undefined
              }
            />
            <Button type="submit" loading={pending} className="shrink-0">
              <Users aria-hidden className="h-4 w-4" />
              Invite
            </Button>
          </div>
          <FieldError id="share-error" errors={state.fieldErrors?.email} />
          {state.error ? (
            <p role="alert" className="text-sm text-danger">
              {state.error}
            </p>
          ) : null}
        </form>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            People with access
          </p>
          {shares.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border px-3 py-3 text-sm text-muted-foreground">
              Only you, so far.
            </p>
          ) : (
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
              {shares.map((share) => (
                <li
                  key={share.email}
                  className="flex items-center justify-between gap-3 bg-card px-3 py-2.5"
                >
                  <span className="min-w-0 truncate text-sm">
                    {share.email}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemove(share.email)}
                    disabled={removing}
                    className="shrink-0 text-muted-foreground hover:text-danger"
                  >
                    <UserMinus aria-hidden className="h-4 w-4" />
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
          >
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeleteSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="danger" loading={pending}>
      Delete permanently
    </Button>
  );
}

function DeleteDialog({
  listId,
  listName,
  open,
  onOpenChange,
}: {
  listId: string;
  listName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete “{listName}”?</DialogTitle>
          <DialogDescription>
            This removes the list and every item inside it. This can&apos;t be
            undone.
          </DialogDescription>
        </DialogHeader>
        <form
          action={deleteList.bind(null, listId)}
          className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"
        >
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
          >
            Keep list
          </Button>
          <DeleteSubmitButton />
        </form>
      </DialogContent>
    </Dialog>
  );
}
