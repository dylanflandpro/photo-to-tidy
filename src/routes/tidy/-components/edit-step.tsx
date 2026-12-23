import { Button } from "@/components/ui/button";

import type { Item } from "../-lib/items";
import { ItemList } from "./item-list";

interface EditStepProps {
  items: Item[];
  onItemsChange: (items: Item[]) => void;
  onContinue: () => void;
  onBack: () => void;
}

export function EditStep({ items, onItemsChange, onContinue, onBack }: EditStepProps) {
  const selectedCount = items.filter((item) => item.selected).length;

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold">Objets détectés</h2>
        <p className="text-sm text-muted-foreground">
          Sélectionnez les objets à ranger et modifiez la liste si nécessaire
        </p>
      </div>

      <div className="flex-1 overflow-y-auto">
        <ItemList items={items} onItemsChange={onItemsChange} />
      </div>

      <div className="flex gap-3">
        <Button variant="secondary" onClick={onBack} className="flex-1">
          Retour
        </Button>
        <Button onClick={onContinue} disabled={selectedCount === 0} className="flex-1">
          Continuer ({selectedCount})
        </Button>
      </div>
    </div>
  );
}
