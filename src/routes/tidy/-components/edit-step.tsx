import { Button } from "@/components/ui/button";

import { ItemList } from "./item-list";

interface EditStepProps {
  items: string[];
  selectedItems: Set<string>;
  onItemsChange: (items: string[]) => void;
  onSelectionChange: (selected: Set<string>) => void;
  onContinue: () => void;
  onBack: () => void;
}

export function EditStep({
  items,
  selectedItems,
  onItemsChange,
  onSelectionChange,
  onContinue,
  onBack,
}: EditStepProps) {
  const hasSelection = selectedItems.size > 0;

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold">Objets détectés</h2>
        <p className="text-sm text-muted-foreground">
          Sélectionnez les objets à ranger et modifiez la liste si nécessaire
        </p>
      </div>

      <div className="flex-1 overflow-y-auto">
        <ItemList
          items={items}
          selectedItems={selectedItems}
          onItemsChange={onItemsChange}
          onSelectionChange={onSelectionChange}
        />
      </div>

      <div className="flex gap-3">
        <Button variant="secondary" onClick={onBack} className="flex-1">
          Retour
        </Button>
        <Button onClick={onContinue} disabled={!hasSelection} className="flex-1">
          Continuer ({selectedItems.size})
        </Button>
      </div>
    </div>
  );
}
