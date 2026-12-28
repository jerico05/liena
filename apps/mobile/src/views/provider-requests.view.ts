import { YeriaUI } from "@numerum-tech/yeriasdk";
import type { BaseView } from "@numerum-tech/yeriasdk";
import { ICONS } from "../config/icons";
import { SCREENS } from "../config/screens";
import type { ProviderRequestItem } from "../types/catalog";
import { REQUEST_STATUS_LABELS, buildNoRequestsView } from "./requests-shared";

/** Demandes reçues par le prestataire connecté. */
export function buildProviderRequestsView(requests: ProviderRequestItem[]): BaseView {
  if (requests.length === 0) {
    return buildNoRequestsView({
      viewId: "liena-provider-requests-empty",
      audience: "provider",
      backLabel: "Retour à la gestion",
      backUrl: SCREENS.providerManage,
    });
  }

  const view = YeriaUI.createActionListView("liena-provider-requests", "Mes demandes").setIntro(
    "Demandes que les clients t’ont envoyées",
  );

  for (const request of requests) {
    const status = REQUEST_STATUS_LABELS[request.status] ?? request.status;
    const gps =
      request.locationLat && request.locationLon
        ? `GPS ${request.locationLat}, ${request.locationLon}`
        : null;
    const description = [status, request.clientContact, request.zone ?? "Zone non précisée", gps]
      .filter(Boolean)
      .join(" · ")
      .slice(0, 240);
    view.addAction(`request-${request.id}`, `Demande #${request.id}`, description, ICONS.requestItem, false, {
      url: SCREENS.providerManage,
    });
  }

  return view;
}