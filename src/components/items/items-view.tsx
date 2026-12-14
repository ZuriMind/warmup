"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  CalendarDays,
  CheckCircle2,
  GripVertical,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import {
  useActionState,
  useEffect,
  useOptimistic,
  useState,
  useTransition,
} from "react";
import { toast } from "sonner";

import {
  deleteItem,
  editItem,
  reorderItems,
  toggleItem,
  type ActionResult,
} from "@/app/(app)/lists/actions";
import { Button } from "@/components/ui/button";
import { FieldError, Input } from "@/components/ui/input";
import type { Item } from "@/lib/items";
import { splitItems } from "@/lib/items";
import { cn, formatDueDate, isOverdue } from "@/lib/utils";

export type ItemFilter = "all" | "open" | "done";

function EmptyState({
  filter,
  hasItems,
}: {
  filter: ItemFilter;
  hasItems: boolean;
}) {
  let title = "A clean slate.";
  let body = "Add your first item above and keep it small.";

  if (filter === "done") {
    title = "Nothing checked off yet.";
    body = "Finished items will collect here, out of the way.";
  } else if (filter === "open" && hasItems) {
    title = "Nothing open.";
    body = "Everything on this list is done. Enjoy the quiet.";
  } else if (filter === "all" && hasItems) {
    title = "Nothing here yet.";
    body = "Add an item above, or switch to Done to see finished work.";
  }

  return (
    <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-12 text-center">
      <span className="mx-auto grid h-10 w-10 place-items-center rounded-xl bg-accent text-accent-foreground">
        <CheckCircle2 aria-hidden className="h-5 w-5" />
      </span>
      <h3 className="mt-3 text-sm font-semibold">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-muted-foreground">
        {body}
      </p>
    </div>
  );
}

export function ItemsView({
  listId,
  items,
  filter,
}: {
  listId: string;
  items: Item[];
  filter: ItemFilter;
}) {
  const { open, done } = splitItems(items);
  const [optimisticOpen, reorderOpen] = useOptimistic(
    open,
    (_current, next: Item[]) => next,
  );
  const [, startTransition] = useTransition();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = optimisticOpen.findIndex((item) => item.id === active.id);
    const newIndex = optimisticOpen.findIndex((item) => item.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const next = arrayMove(optimisticOpen, oldIndex, newIndex);

    startTransition(async () => {
      reorderOpen(next);
      await reorderItems(
        listId,
        next.map((item) => item.id),
      );
    });
  }

  const showOpen = filter !== "done";
  const showDone = filter !== "open";
  const nothingToShow =
    (filter === "all" && items.length === 0) ||
    (filter === "open" && open.length === 0) ||
    (filter === "done" && done.length === 0);

  return (
    <div className="space-y-6">
      {showOpen && optimisticOpen.length > 0 ? (
        <section aria-label="Open items">
          <DndContext
            id={`items-${listId}`}
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={optimisticOpen.map((item) => item.id)}
              strategy={verticalListSortingStrategy}
            >
              <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(23,32,26,0.04)]">
                {optimisticOpen.map((item) => (
                  <SortableItem
                    key={item.id}
                    item={item}
                    listId={listId}
                    sortable
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
          <p className="mt-2 px-1 text-xs text-muted-foreground">
            Drag the handle to reorder. Keyboard: focus a handle, press Space,
            then use the arrow keys.
          </p>
        </section>
      ) : null}

      {showDone && done.length > 0 ? (
        <section aria-labelledby="done-heading">
          <div className="mb-2.5 flex items-center gap-3 px-1">
            <h2
              id="done-heading"
              className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground"
            >
              Done
            </h2>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] tabular-nums text-muted-foreground">
              {done.length}
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card/70">
            {done.map((item) => (
              <SortableItem
                key={item.id}
                item={item}
                listId={listId}
                sortable={false}
              />
            ))}
          </ul>
        </section>
      ) : null}

      {nothingToShow ? (
        <EmptyState filter={filter} hasItems={items.length > 0} />
      ) : null}
    </div>
  );
}

function SortableItem({
  item,
  listId,
  sortable,
}: {
  item: Item;
  listId: string;
  sortable: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled: !sortable });

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={cn(
        "bg-card",
        item.is_done && "bg-card/60",
        isDragging && "relative z-10 shadow-xl ring-1 ring-ring/30",
      )}
    >
      <ItemRow
        item={item}
        listId={listId}
        dragHandle={
          sortable ? (
            <button
              type="button"
              {...attributes}
              {...listeners}
              aria-label={`Reorder ${item.body}`}
              className="touch-none rounded-lg p-1.5 text-muted-foreground/50 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <GripVertical aria-hidden className="h-4 w-4" />
            </button>
          ) : null
        }
      />
    </li>
  );
}

function ItemRow({
  item,
  listId,
  dragHandle,
}: {
  item: Item;
  listId: string;
  dragHandle: React.ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [optimisticDone, setOptimisticDone] = useOptimistic(
    item.is_done,
    (_current, next: boolean) => next,
  );
  const [pending, startTransition] = useTransition();

  const overdue = isOverdue(item.due_date, optimisticDone);

  function handleToggle() {
    const next = !item.is_done;
    startTransition(async () => {
      setOptimisticDone(next);
      try {
        await toggleItem(listId, item.id, next);
      } catch {
        toast.error("Couldn’t update that item. Try again.");
      }
    });
  }

  function handleDelete() {
    startTransition(async () => {
      try {
        await deleteItem(listId, item.id);
        toast.success("Item deleted.");
      } catch {
        toast.error("Couldn’t delete that item. Try again.");
      }
    });
  }

  if (editing) {
    return (
      <EditItemForm
        item={item}
        listId={listId}
        onCancel={() => setEditing(false)}
        onSaved={() => setEditing(false)}
      />
    );
  }

  return (
    <div className="flex items-start gap-2 px-2.5 py-3 sm:gap-3 sm:px-4">
      <div className="flex items-center gap-1 pt-0.5">
        {dragHandle}
        <input
          id={`item-${item.id}`}
          type="checkbox"
          checked={optimisticDone}
          onChange={handleToggle}
          disabled={pending}
          className="h-5 w-5 shrink-0 cursor-pointer rounded-md border-border"
          style={{ accentColor: "var(--primary)" }}
        />
        <label htmlFor={`item-${item.id}`} className="sr-only">
          Mark “{item.body}” as {optimisticDone ? "not done" : "done"}
        </label>
      </div>

      <div className="min-w-0 flex-1 py-0.5">
        <p
          className={cn(
            "break-words text-sm leading-6 text-foreground",
            optimisticDone && "text-muted-foreground line-through",
          )}
        >
          {item.body}
        </p>
        {item.due_date ? (
          <p
            className={cn(
              "mt-1 inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium",
              overdue
                ? "bg-danger-soft text-danger"
                : "bg-muted text-muted-foreground",
              optimisticDone && "bg-transparent px-0 text-muted-foreground",
            )}
          >
            <CalendarDays aria-hidden className="h-3 w-3" />
            {overdue ? "Overdue" : "Due"} {formatDueDate(item.due_date)}
            {overdue ? <span className="sr-only">, overdue</span> : null}
          </p>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setEditing(true)}
          disabled={pending}
          aria-label={`Edit ${item.body}`}
          title="Edit item"
        >
          <Pencil aria-hidden className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handleDelete}
          disabled={pending}
          aria-label={`Delete ${item.body}`}
          title="Delete item"
          className="hover:text-danger"
        >
          <Trash2 aria-hidden className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

const initialState: ActionResult = {};

function EditItemForm({
  item,
  listId,
  onCancel,
  onSaved,
}: {
  item: Item;
  listId: string;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const action = editItem.bind(null, listId, item.id);
  const [state, formAction, pending] = useActionState(action, initialState);
  const [body, setBody] = useState(item.body);

  useEffect(() => {
    if (state.success) {
      toast.success("Item updated.");
      onSaved();
    }
  }, [state, onSaved]);

  return (
    <form
      action={formAction}
      className="space-y-2 bg-muted/40 px-3 py-3 sm:px-4"
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="flex-1">
          <label htmlFor={`edit-${item.id}`} className="sr-only">
            Item text
          </label>
          <Input
            id={`edit-${item.id}`}
            name="body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={500}
            required
            autoFocus
            aria-invalid={state.fieldErrors?.body ? true : undefined}
            aria-describedby={
              state.fieldErrors?.body ? `edit-${item.id}-error` : undefined
            }
            className="h-10"
            onKeyDown={(event) => {
              if (event.key === "Escape") onCancel();
            }}
          />
        </div>
        <div className="relative">
          <label htmlFor={`edit-due-${item.id}`} className="sr-only">
            Due date (optional)
          </label>
          <CalendarDays
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />
          <input
            id={`edit-due-${item.id}`}
            name="dueDate"
            type="date"
            defaultValue={item.due_date ?? ""}
            className="h-10 w-full rounded-xl border border-border bg-card pl-9 pr-2.5 text-sm text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 sm:w-[152px]"
            aria-describedby={
              state.fieldErrors?.dueDate
                ? `edit-due-${item.id}-error`
                : undefined
            }
          />
        </div>
      </div>
      <FieldError
        id={`edit-${item.id}-error`}
        errors={state.fieldErrors?.body}
      />
      <FieldError
        id={`edit-due-${item.id}-error`}
        errors={state.fieldErrors?.dueDate}
      />
      {state.error ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" loading={pending}>
          Save
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={onCancel}
          disabled={pending}
        >
          <X aria-hidden className="h-3.5 w-3.5" />
          Cancel
        </Button>
        <span className="ml-auto hidden text-[11px] text-muted-foreground sm:block">
          Press Esc to cancel
        </span>
      </div>
    </form>
  );
}
