import { describe, expect, it } from "vitest";

import type { Item } from "./items";
import { filterItems, openItemCount, sortItems, splitItems } from "./items";

function item(overrides: Partial<Item>): Item {
  return {
    id: crypto.randomUUID(),
    list_id: "list",
    body: "Item",
    is_done: false,
    completed_at: null,
    due_date: null,
    position: 0,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("sortItems", () => {
  it("puts open items first in manual order, then done items", () => {
    const items = [
      item({
        body: "done older",
        is_done: true,
        completed_at: "2026-01-01T00:00:00Z",
      }),
      item({ body: "open second", position: 1 }),
      item({
        body: "done newer",
        is_done: true,
        completed_at: "2026-01-02T00:00:00Z",
      }),
      item({ body: "open first", position: 0 }),
    ];

    expect(sortItems(items).map((entry) => entry.body)).toEqual([
      "open first",
      "open second",
      "done newer",
      "done older",
    ]);
  });
});

describe("counts and filters", () => {
  const items = [
    item({ body: "a", is_done: true }),
    item({ body: "b" }),
    item({ body: "c" }),
  ];

  it("counts only open items", () => {
    expect(openItemCount(items)).toBe(2);
  });

  it("splits and filters by status", () => {
    expect(splitItems(items).open.map((entry) => entry.body)).toEqual([
      "b",
      "c",
    ]);
    expect(splitItems(items).done.map((entry) => entry.body)).toEqual(["a"]);
    expect(filterItems(items, "open")).toHaveLength(2);
    expect(filterItems(items, "done")).toHaveLength(1);
    expect(filterItems(items, "all")).toHaveLength(3);
  });
});
