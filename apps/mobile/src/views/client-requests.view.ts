import { YeriaUI } from "@numerum-tech/yeriasdk";
import type { BaseView } from "@numerum-tech/yeriasdk";
import { ICONS } from "../config/icons";
import { SCREENS } from "../config/screens";
import type { ProviderRequestItem } from "../types/catalog";

const STATUS_LABELS: Record<string, string> = {
  SENT: "Envoyée",
  ACCEPTED: "Acceptée",
  DECLINED: "Refusée",
  COMPLETED: "Terminée",
};

/** Demandes du client connecté — ActionListView. */
export function buildClientRequestsView(requests: ProviderRequestItem[]): BaseView {
  const view = YeriaUI.createActionListView("liena-client-requests", "Mes demandes").setIntro(
    "Retrouve l’historique de tes demandes de service",
  );

  if (requests.length === 0) {
    return view.addAction("empty", "Aucune demande", "Tes demandes envoyées s’afficheront ici.", ICONS.empty, true, {
      url: SCREENS.home,
    });
  }

  for (const request of requests) {
    const status = STATUS_LABELS[request.status] ?? request.status;
    const description = [status, request.zone ?? "Zone non précisée", request.description]
      .filter(Boolean)
      .join(" · ")
      .slice(0, 240);
    view.addAction(`my-request-${request.id}`, `Demande #${request.id}`, description, ICONS.requestItem, false, {
      url: SCREENS.home,
    });
  }

  return view;
}