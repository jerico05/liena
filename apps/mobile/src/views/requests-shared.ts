import { YeriaUI } from "@numerum-tech/yeriasdk";
import type { BaseView } from "@numerum-tech/yeriasdk";

export const REQUEST_STATUS_LABELS: Record<string, string> = {
  SENT: "Envoyée",
  ACCEPTED: "Acceptée",
  DECLINED: "Refusée",
  COMPLETED: "Terminée",
};

export type RequestsAudience = "client" | "provider";

export function buildNoRequestsView(options: {
  viewId: string;
  audience: RequestsAudience;
  backLabel: string;
  backUrl: string;
}): BaseView {
  const body =
    options.audience === "client"
      ? "Tu n’as pas encore envoyé de demande à un prestataire. Parcours les services pour en créer une."
      : "Aucune demande ne t’est adressée pour le moment. Les nouvelles demandes s’afficheront ici dès qu’un client te contacte.";

  return YeriaUI.createMessageView(options.viewId, "Pas de demande pour le moment")
    .setIntro("Mes demandes")
    .setBody(body)
    .setSeverity("info")
    .addAction(options.backLabel, { go: options.backUrl });
}