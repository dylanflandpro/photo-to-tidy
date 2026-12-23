import { useState } from "react";
import { PlusIcon, XIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

import { createItem, type Item } from "../-lib/items";

interface ItemListProps {
  items: Item[];
  onItemsChange: (items: Item[]) => void;
}

export function ItemList({ items, onItemsChange }: ItemListProps) {
  const [newItem, setNewItem] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");

  const selectedCount = items.filter((item) => item.selected).length;

  function updateItem(id: number, changes: Partial<Item>) {
    onItemsChange(items.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  }

  function handleRemove(id: number) {
    onItemsChange(items.filter((item) => item.id !== id));
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newItem.trim()) return;

    onItemsChange([...items, createItem(newItem.trim())]);
    setNewItem("");
  }

  function startEdit(item: Item) {
    setEditingId(item.id);
    setEditValue(item.label);
  }

  function saveEdit() {
    if (editingId !== null && editValue.trim()) {
      updateItem(editingId, { label: editValue.trim() });
    }
    setEditingId(null);
  }

  function handleSelectAll(selected: boolean) {
    onItemsChange(items.map((item) => ({ ...item, selected })));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">
          {selectedCount} / {items.length} sélectionné{selectedCount > 1 ? "s" : ""}
        </span>
        <div className="flex gap-2">
          <Button variant="ghost" size="xs" onClick={() => handleSelectAll(true)}>
            Tout
          </Button>
          <Button variant="ghost" size="xs" onClick={() => handleSelectAll(false)}>
            Aucun
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {items.map((item) => (
          <div
            key={item.id}
            className={cn(
              "flex items-center gap-3 rounded-lg border p-3 transition-colors",
              item.selected ? "border-foreground/20 bg-foreground/5" : "border-border",
            )}
          >
            <Checkbox
              aria-label={item.label}
              checked={item.selected}
              onCheckedChange={(selected) => updateItem(item.id, { selected })}
            />

            {editingId === item.id ? (
              <Input
                aria-label="Nouveau nom"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onBlur={saveEdit}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveEdit();
                  if (e.key === "Escape") setEditingId(null);
                }}
                autoFocus
                className="flex-1"
              />
            ) : (
              <button
                type="button"
                aria-label={`Renommer ${item.label}`}
                className="flex-1 cursor-pointer text-left"
                onClick={() => startEdit(item)}
              >
                {item.label}
              </button>
            )}

            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Supprimer ${item.label}`}
              onClick={() => handleRemove(item.id)}
            >
              <XIcon />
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
        <Button
          type="submit"
          variant="secondary"
          size="icon"
          aria-label="Ajouter"
          disabled={!newItem.trim()}
        >
          <PlusIcon />
        </Button>
      </form>
    </div>
  );
}
