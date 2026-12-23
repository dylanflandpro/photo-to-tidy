import { useState } from "react";
import { ExternalLinkIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

import { setApiKey } from "../-lib/storage";
import { validateApiKey } from "../-lib/todoist";

interface ApiKeyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onKeySet: () => void;
}

export function ApiKeyDialog({ open, onOpenChange, onKeySet }: ApiKeyDialogProps) {
  const [apiKey, setApiKeyValue] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!apiKey.trim()) return;

    setIsValidating(true);
    setError(null);

    try {
      if (await validateApiKey(apiKey.trim())) {
        setApiKey(apiKey.trim());
        onKeySet();
        onOpenChange(false);
        setApiKeyValue("");
      } else {
        setError("Clé API invalide. Vérifiez et réessayez.");
      }
    } catch {
      setError("Todoist est injoignable. Vérifiez votre connexion et réessayez.");
    } finally {
      setIsValidating(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Clé API Todoist</DialogTitle>
          <DialogDescription>
            Entrez votre clé API Todoist pour envoyer les tâches.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Input
              type="password"
              aria-label="Clé API Todoist"
              placeholder="Votre clé API Todoist"
              value={apiKey}
              onChange={(e) => setApiKeyValue(e.target.value)}
              autoFocus
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          <a
            href="https://todoist.com/app/settings/integrations/developer"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            Obtenir une clé API
            <ExternalLinkIcon className="size-3" />
          </a>

          <DialogFooter>
            <Button type="submit" disabled={isValidating || !apiKey.trim()}>
              {isValidating && <Spinner />}
              Valider
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
