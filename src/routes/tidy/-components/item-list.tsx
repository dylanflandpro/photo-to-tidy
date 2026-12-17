import { useState } from "react";
import { PlusIcon, XIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

interface ItemListProps {
  items: string[];
  selectedItems: Set<string>;
  onItemsChange: (items: string[]) => void;
  onSelectionChange: (selected: Set<string>) => void;
}

export function ItemList({
  items,
  selectedItems,
  onItemsChange,
  onSelectionChange,
}: ItemListProps) {
  const [newItem, setNewItem] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");

  function handleToggle(item: string) {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(item)) {
      newSelected.delete(item);
    } else {
      newSelected.add(item);
    }
    onSelectionChange(newSelected);
  }

  function handleRemove(index: number) {
    const item = items[index];
    const newItems = items.filter((_, i) => i !== index);
    onItemsChange(newItems);

    const newSelected = new Set(selectedItems);
    newSelected.delete(item);
    onSelectionChange(newSelected);
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newItem.trim()) return;

    const trimmed = newItem.trim();
    onItemsChange([...items, trimmed]);

    const newSelected = new Set(selectedItems);
    newSelected.add(trimmed);
    onSelectionChange(newSelected);

    setNewItem("");
  }

  function startEdit(index: number) {
    setEditingIndex(index);
    setEditValue(items[index]);
  }

  function saveEdit() {
    if (editingIndex === null || !editValue.trim()) {
      setEditingIndex(null);
      return;
    }

    const oldItem = items[editingIndex];
    const newItems = [...items];
    newItems[editingIndex] = editValue.trim();
    onItemsChange(newItems);

    if (selectedItems.has(oldItem)) {
      const newSelected = new Set(selectedItems);
      newSelected.delete(oldItem);
      newSelected.add(editValue.trim());
      onSelectionChange(newSelected);
    }

    setEditingIndex(null);
  }

  function handleSelectAll() {
    onSelectionChange(new Set(items));
  }

  function handleDeselectAll() {
    onSelectionChange(new Set());
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">
          {selectedItems.size} / {items.length} sélectionné{selectedItems.size > 1 ? "s" : ""}
        </span>
        <div className="flex gap-2">
          <Button variant="ghost" size="xs" onClick={handleSelectAll}>
            Tout
          </Button>
          <Button variant="ghost" size="xs" onClick={handleDeselectAll}>
            Aucun
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {items.map((item, index) => (
          <div
            key={`${item}-${index}`}
            className={cn(
              "group flex items-center gap-3 rounded-lg border p-3 transition-colors",
              selectedItems.has(item) ? "border-foreground/20 bg-foreground/5" : "border-border",
            )}
          >
            <Checkbox
              checked={selectedItems.has(item)}
              onCheckedChange={() => handleToggle(item)}
            />

            {editingIndex === index ? (
              <Input
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onBlur={saveEdit}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveEdit();
                  if (e.key === "Escape") setEditingIndex(null);
                }}
                autoFocus
                className="flex-1"
              />
            ) : (
              <span className="flex-1 cursor-pointer" onClick={() => startEdit(index)}>
                {item}
              </span>
            )}

            <Button
              variant="ghost"
              size="icon-xs"
              className="opacity-0 transition-opacity group-hover:opacity-100"
              onClick={() => handleRemove(index)}
            >
              <XIcon className="size-3" />
            </Button>
          </div>
        ))}
      </div>

      <form onSubmit={handleAdd} className="flex gap-2">
        <Input
          placeholder="Ajouter un objet..."
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          className="flex-1"
        />
        <Button type="submit" variant="secondary" size="icon" disabled={!newItem.trim()}>
          <PlusIcon />
        </Button>
      </form>
    </div>
  );
}
