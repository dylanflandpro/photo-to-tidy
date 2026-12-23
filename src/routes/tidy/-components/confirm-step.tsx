import { useEffect, useState } from "react";
import { SettingsIcon, CheckCircle2Icon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";

import type { Item } from "../-lib/items";
import { getApiKey, hasApiKey } from "../-lib/storage";
import { getProjects, addTasks, type TodoistProject } from "../-lib/todoist";
import { ApiKeyDialog } from "./api-key-dialog";

interface ConfirmStepProps {
  items: Item[];
  sentCount: number;
  onSent: (sent: Item[]) => void;
  onSuccess: () => void;
  onBack: () => void;
  onNewCapture: () => void;
}

export function ConfirmStep({
  items,
  sentCount,
  onSent,
  onSuccess,
  onBack,
  onNewCapture,
}: ConfirmStepProps) {
  const [showApiKeyDialog, setShowApiKeyDialog] = useState(false);
  const [projects, setProjects] = useState<TodoistProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  async function loadProjects() {
    const apiKey = getApiKey();
    if (!apiKey) {
      setShowApiKeyDialog(true);
      return;
    }

    setIsLoadingProjects(true);
    try {
      const projectList = await getProjects(apiKey);
      setProjects(projectList);

      const inbox = projectList.find((p) => p.is_inbox_project);
      if (inbox) {
        setSelectedProjectId(inbox.id);
      } else if (projectList.length > 0) {
        setSelectedProjectId(projectList[0].id);
      }
    } catch {
      toast.error("Impossible de charger les projets");
      setShowApiKeyDialog(true);
    } finally {
      setIsLoadingProjects(false);
    }
  }

  useEffect(() => {
    if (hasApiKey()) {
      loadProjects();
    } else {
      setShowApiKeyDialog(true);
    }
  }, []);

  async function handleSend() {
    const apiKey = getApiKey();
    if (!apiKey || !selectedProjectId) return;

    setIsSending(true);
    const sent = await addTasks(apiKey, items, selectedProjectId);
    const failedCount = items.length - sent.length;
    setIsSending(false);
    // Only what is not confirmed as sent stays in the list. If Todoist created a task but its
    // answer got lost, sending again duplicates it: the REST API has no idempotency key.
    onSent(sent);

    if (failedCount === 0) {
      setIsSuccess(true);
      onSuccess();
      return;
    }

    toast.error(
      `${sent.length} envoyée(s), ${failedCount} en échec. Vous pouvez renvoyer le reste.`,
    );
  }

  function handleApiKeySet() {
    loadProjects();
  }

  if (isSuccess) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6">
        <CheckCircle2Icon className="size-16 text-foreground" />
        <div className="text-center">
          <h2 className="text-xl font-semibold">Tâches envoyées !</h2>
          <p className="mt-1 text-muted-foreground">
            {sentCount} tâche{sentCount > 1 ? "s" : ""} ajoutée{sentCount > 1 ? "s" : ""} à Todoist
          </p>
        </div>
        <Button size="lg" onClick={onNewCapture}>
          Nouvelle capture
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <ApiKeyDialog
        open={showApiKeyDialog}
        onOpenChange={setShowApiKeyDialog}
        onKeySet={handleApiKeySet}
      />

      <div>
        <h2 className="text-lg font-semibold">Confirmation</h2>
        <p className="text-sm text-muted-foreground">
          Choisissez le projet Todoist et envoyez les tâches
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="todoist-project" className="text-sm font-medium">
            Projet Todoist
          </label>
          {isLoadingProjects ? (
            <div className="flex h-9 items-center gap-2">
              <Spinner />
              <span className="text-sm text-muted-foreground">Chargement...</span>
            </div>
          ) : (
            <Select
              value={selectedProjectId}
              // Base UI renders the raw value in SelectValue unless items maps it to a label
              items={projects.map((p) => ({ value: p.id, label: p.name }))}
              onValueChange={(value) => value && setSelectedProjectId(value)}
            >
              <SelectTrigger id="todoist-project">
                <SelectValue placeholder="Sélectionner un projet" />
              </SelectTrigger>
              <SelectContent>
                {projects.map((project) => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.name}
                    {project.is_inbox_project && " (Inbox)"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <div className="rounded-lg border p-4">
          <h3 className="mb-2 text-sm font-medium">
            {items.length} tâche{items.length > 1 ? "s" : ""} à envoyer
          </h3>
          <ul className="space-y-1 text-sm text-muted-foreground">
            {items.slice(0, 5).map((item) => (
              <li key={item.id}>• Ranger: {item.label}</li>
            ))}
            {items.length > 5 && (
              <li>
                ... et {items.length - 5} autre{items.length - 5 > 1 ? "s" : ""}
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="mt-auto flex flex-col gap-3">
        <div className="flex gap-3">
          <Button variant="secondary" onClick={onBack} disabled={isSending} className="flex-1">
            Retour
          </Button>
          <Button
            onClick={handleSend}
            disabled={isSending || !selectedProjectId || isLoadingProjects}
            className="flex-1"
          >
            {isSending && <Spinner />}
            Envoyer ({items.length})
          </Button>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowApiKeyDialog(true)}
          className="self-center"
        >
          <SettingsIcon className="size-3" />
          Modifier la clé API
        </Button>
      </div>
    </div>
  );
}
