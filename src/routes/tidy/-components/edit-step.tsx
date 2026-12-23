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

      <div className="flex-1">
        <ItemList items={items} onItemsChange={onItemsChange} />
      </div>

      <div className="sticky bottom-0 -mx-4 flex gap-3 border-t bg-background px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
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
