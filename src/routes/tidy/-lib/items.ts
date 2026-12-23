export interface Item {
  id: number;
  label: string;
  selected: boolean;
}

let nextId = 0;

export function createItem(label: string): Item {
  return { id: nextId++, label, selected: true };
}
