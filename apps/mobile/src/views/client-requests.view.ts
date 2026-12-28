import { YeriaUI } from "@numerum-tech/yeriasdk";
import type { BaseView } from "@numerum-tech/yeriasdk";
import { ICONS } from "../config/icons";
import { SCREENS } from "../config/screens";
import type { ProviderRequestItem } from "../types/catalog";
import { REQUEST_STATUS_LABELS, buildNoRequestsView } from "./requests-shared";

/** Demandes envoyées par le client connecté. */
export function buildClientRequestsView(requests: ProviderRequestItem[]): BaseView {
  if (requests.length === 0) {
    return buildNoRequestsView({
      viewId: "liena-client-requests-empty",
      audience: "client",
      backLabel: "Retour à l’accueil",
      backUrl: SCREENS.home,
    });
  }

  const view = YeriaUI.createActionListView("liena-client-requests", "Mes demandes").setIntro(
    "Demandes que tu as envoyées aux prestataires",
  );

  for (const request of requests) {
    const status = REQUEST_STATUS_LABELS[request.status] ?? request.status;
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