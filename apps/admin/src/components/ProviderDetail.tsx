import { useEffect, useState, type ReactNode } from "react";
import { ApiError, apiRequest, isAbortError } from "../lib/api";
import { formatDate, initials } from "../lib/format";
import type {
  ProviderDetail as ProviderDetailData,
  ProviderDetailResponse,
  ProviderMediaRef,
} from "../lib/types";
import { ConfirmDialog } from "./ConfirmDialog";
import {
  IconArrowLeft,
  IconBriefcase,
  IconCalendar,
  IconCategory,
  IconCheck,
  IconCoin,
  IconGavel,
  IconHistory,
  IconId,
  IconImage,
  IconPhone,
  IconPin,
  IconTrash,
  IconUser,
  IconX,
} from "./Icons";
import { StatusBadge } from "./StatusBadge";

type ProviderDetailProps = {
  providerId: string;
  onBack: () => void;
  onReviewed: (message: string) => void;
  onUnauthorized: () => void;
};

type Decision = "VERIFY" | "REJECT";

export function ProviderDetail({ providerId, onBack, onReviewed, onUnauthorized }: ProviderDetailProps) {
  const [provider, setProvider] = useState<ProviderDetailData | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteReason, setDeleteReason] = useState("");
  const [notes, setNotes] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    apiRequest<ProviderDetailResponse>(`/providers/${providerId}`, { signal: controller.signal })
      .then((body) => {
        setProvider(body.data);
        setError("");
      })
      .catch((caught: unknown) => {
        if (isAbortError(caught)) return;
        if (caught instanceof ApiError && caught.status === 401) {
          onUnauthorized();
          return;
        }
        setError(caught instanceof ApiError ? caught.message : "Impossible d’ouvrir la fiche.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [providerId, reloadKey, onUnauthorized]);

  async function submitDelete() {
    if (deleteReason.trim().length < 3) return;
    setDialogError("");
    setIsSubmitting(true);
    try {
      await apiRequest(`/providers/${providerId}/delete`, {
        method: "POST",
        body: JSON.stringify({ reason: deleteReason.trim() }),
      });
      onReviewed("Le profil prestataire a été supprimé définitivement.");
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        onUnauthorized();
        return;
      }
      if (caught instanceof ApiError && caught.status === 409) {
        setDeleteOpen(false);
        setError(caught.message);
        setReloadKey((current) => current + 1);
        return;
      }
      setDialogError(caught instanceof ApiError ? caught.message : "La suppression a échoué.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submitDecision() {
    if (!decision) return;
    setDialogError("");
    setIsSubmitting(true);
    try {
      await apiRequest(`/providers/${providerId}/review`, {
        method: "POST",
        body: JSON.stringify({
          decision,
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        }),
      });
      onReviewed(
        decision === "VERIFY"
          ? "Le profil est approuvé et peut être visible par les clients."
          : "La candidature a été refusée.",
      );
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        onUnauthorized();
        return;
      }
      if (caught instanceof ApiError && caught.status === 409) {
        setDecision(null);
        setError(caught.message);
        setReloadKey((current) => current + 1);
        return;
      }
      setDialogError(caught instanceof ApiError ? caught.message : "La décision n’a pas pu être enregistrée.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading && !provider) {
    return (
      <div className="content-loading panel">
        <p>Chargement de la fiche…</p>
      </div>
    );
  }
  if (!provider) {
    return (
      <section className="panel">
        <p className="form-message form-error panel-empty" role="alert">{error || "Cette fiche est introuvable."}</p>
        <button type="button" className="back-link detail-back" onClick={onBack}>Retour</button>
      </section>
    );
  }

  const canReview = provider.status === "PENDING";
  const canDelete = provider.status === "APPROVED";
  const rejectNeedsNote = notes.trim().length < 3;
  const mediaRefs = getMediaReferences(provider.mediaRefs);
  const mapsUrl = buildMapsUrl(provider.locationLat, provider.locationLon);

  return (
    <>
      <button type="button" className="page-back detail-back" onClick={onBack}>
        <IconArrowLeft className="page-back-icon" aria-hidden="true" />
        Retour aux prestataires
      </button>
      {error && <p className="form-message form-error notice" role="alert">{error}</p>}

      <section className="provider-hero panel provider-hero--modern">
        <div className="provider-hero-main">
          <span className="provider-hero-avatar provider-hero-initials">
            {initials(provider.displayName)}
          </span>
          <div className="provider-hero-copy">
            <p className="provider-hero-eyebrow">Fiche prestataire</p>
            <h1>{provider.displayName}</h1>
            <p className="provider-hero-subtitle">
              <span className="provider-hero-chip">
                <IconCategory className="provider-hero-chip-icon" aria-hidden="true" />
                {provider.categoryLabel}
              </span>
              <span className="provider-hero-chip">
                <IconPin className="provider-hero-chip-icon" aria-hidden="true" />
                {provider.zone}
              </span>
            </p>
            <div className="provider-hero-badges">
              <StatusBadge status={provider.status} />
              {!provider.isActive && <span className="badge badge-suspended">Inactif</span>}
            </div>
          </div>
        </div>
        <ul className="provider-stats provider-stats--modern" aria-label="Informations du profil">
          <li>
            <span className="provider-stat-icon" aria-hidden="true">
              <IconCalendar />
            </span>
            <StatChunk label="Créé le" value={formatDate(provider.createdAt)} />
          </li>
          <li>
            <span className="provider-stat-icon" aria-hidden="true">
              <IconCheck />
            </span>
            <StatChunk label="Approuvé le" value={formatDate(provider.approvedAt)} />
          </li>
          <li>
            <span className="provider-stat-icon" aria-hidden="true">
              <IconCoin />
            </span>
            <StatChunk label="Tarif indicatif" value={provider.indicativePrice ?? "—"} />
          </li>
        </ul>
      </section>

      <div className="provider-detail-grid">
        <div className="provider-detail-main">
          <section className="panel provider-section">
            <SectionHead title="Profil" icon={<IconUser />} />
            <div className="info-grid info-grid--cards">
              <InfoItem icon={<IconCategory />} label="Catégorie" value={provider.categoryLabel} />
              <InfoItem icon={<IconPin />} label="Zone d’intervention" value={provider.zone} />
              <InfoItem icon={<IconPhone />} label="Contact" value={provider.contact} />
              <InfoItem icon={<IconId />} label="Identifiant Yeria" value={provider.yeriaSub} />
            </div>
            <p className="provider-description">
              {provider.description.trim() || "Aucune présentation renseignée."}
            </p>
          </section>

          <section className="panel provider-section">
            <SectionHead title="Services proposés" icon={<IconBriefcase />} />
            <p className="provider-description">{provider.services}</p>
          </section>

          <section className="panel provider-section">
            <SectionHead title="Localisation GPS" icon={<IconPin />} />
            {provider.locationLat && provider.locationLon ? (
              <div className="location-highlight location-highlight--modern provider-inline-note">
                <span className="location-highlight-badge" aria-hidden="true">
                  <IconPin className="location-highlight-icon" />
                </span>
                <div>
                  <strong>
                    {provider.locationLat}, {provider.locationLon}
                  </strong>
                  <span>
                    {provider.locationAccuracy
                      ? `Précision ~${provider.locationAccuracy} m`
                      : "Précision non renseignée"}
                  </span>
                  {mapsUrl && (
                    <a className="text-link text-link--button" href={mapsUrl} target="_blank" rel="noreferrer">
                      Ouvrir dans Google Maps
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <EmptyPanel icon={<IconPin />} message="Position non enregistrée." />
            )}
          </section>

          <section className="panel provider-section">
            <SectionHead title="Photos" icon={<IconImage />} />
            {mediaRefs.length === 0 ? (
              <EmptyPanel icon={<IconImage />} message="Aucune photo fournie." />
            ) : (
              <ul className="provider-media-grid">
                {mediaRefs.map((reference, index) => (
                  <li key={reference.publicId ?? `${reference.url}-${index}`}>
                    <a href={reference.url} target="_blank" rel="noreferrer">
                      <img src={reference.url} alt={`Photo ${index + 1}`} loading="lazy" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="panel provider-decision provider-decision--modern">
          <SectionHead title="Décision" icon={<IconGavel />} variant="decision" />
          {canReview ? (
            <>
              <p className="provider-decision-text">
                Cette candidature est en attente de modération.
              </p>
              <div className="provider-decision-actions">
                <button type="button" className="success-button success-button-block btn-with-icon" onClick={() => openDecision("VERIFY")}>
                  <IconCheck className="btn-icon" aria-hidden="true" />
                  Approuver le profil
                </button>
                <button type="button" className="ghost-danger-button ghost-danger-button-block btn-with-icon" onClick={() => openDecision("REJECT")}>
                  <IconX className="btn-icon" aria-hidden="true" />
                  Refuser la candidature
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="provider-decision-text">
                {provider.status === "APPROVED" && "Ce profil est approuvé et visible côté clients."}
                {provider.status === "REJECTED" && "Cette candidature a été refusée."}
                {provider.status === "SUSPENDED" && "Ce profil est suspendu."}
                {provider.status === "DRAFT" && "Ce profil est encore un brouillon."}
                {provider.status === "ARCHIVED" && "Ce profil est archivé."}
              </p>
              {canDelete && (
                <div className="provider-decision-actions">
                  <button
                    type="button"
                    className="ghost-danger-button ghost-danger-button-block btn-with-icon"
                    onClick={() => {
                      setDeleteReason("");
                      setDialogError("");
                      setDeleteOpen(true);
                    }}
                  >
                    <IconTrash className="btn-icon" aria-hidden="true" />
                    Supprimer le profil
                  </button>
                </div>
              )}
            </>
          )}
          <dl className="provider-timeline">
            <div><dt>Créé le</dt><dd>{formatDate(provider.createdAt)}</dd></div>
            <div><dt>Mis à jour le</dt><dd>{formatDate(provider.updatedAt)}</dd></div>
          </dl>
        </aside>
      </div>

      <section className="panel provider-section">
        <SectionHead title="Historique de modération" icon={<IconHistory />} />
        {provider.moderationDecisions.length === 0 ? (
          <EmptyPanel icon={<IconHistory />} message="Aucune décision enregistrée." />
        ) : (
          <ul className="moderation-timeline">
            {provider.moderationDecisions.map((item) => (
              <li key={item.id} className="moderation-timeline-item">
                <span className="moderation-timeline-dot" aria-hidden="true" />
                <div className="moderation-timeline-body">
                  <strong>{decisionLabel(item.decision)}</strong>
                  <span>{formatDate(item.createdAt)} · {item.adminUsername}</span>
                  {item.reason && <span>{item.reason}</span>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={deleteOpen}
        title="Supprimer le profil prestataire"
        description={`Cette action est irréversible. ${provider.displayName} disparaîtra de la recherche publique et le dossier sera effacé de la base.`}
        confirmLabel="Supprimer définitivement"
        tone="danger"
        isSubmitting={isSubmitting}
        confirmDisabled={deleteReason.trim().length < 3}
        error={dialogError}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={submitDelete}
      >
        <div className="field dialog-field">
          <label htmlFor="delete-reason">Motif de la suppression</label>
          <textarea
            id="delete-reason"
            value={deleteReason}
            maxLength={2000}
            required
            placeholder="Ex. doublon, demande du prestataire, fraude…"
            onChange={(event) => setDeleteReason(event.target.value)}
          />
          {deleteReason.trim().length < 3 && <span className="hint">Trois caractères minimum.</span>}
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={decision !== null}
        title={decision === "REJECT" ? "Refuser la candidature" : "Approuver le profil"}
        description={
          decision === "REJECT"
            ? "Le profil restera enregistré, mais ne sera pas visible publiquement."
            : `${provider.displayName} pourra être visible dans la recherche publique.`
        }
        confirmLabel={decision === "REJECT" ? "Refuser" : "Approuver"}
        tone={decision === "REJECT" ? "danger" : "primary"}
        isSubmitting={isSubmitting}
        confirmDisabled={decision === "REJECT" && rejectNeedsNote}
        error={dialogError}
        onCancel={() => setDecision(null)}
        onConfirm={submitDecision}
      >
        <div className="field dialog-field">
          <label htmlFor="review-notes">{decision === "REJECT" ? "Motif du refus" : "Note interne"}</label>
          <textarea
            id="review-notes"
            value={notes}
            maxLength={2000}
            required={decision === "REJECT"}
            placeholder={decision === "REJECT" ? "Expliquez brièvement le refus" : "Optionnel"}
            onChange={(event) => setNotes(event.target.value)}
          />
          {decision === "REJECT" && rejectNeedsNote && <span className="hint">Trois caractères minimum.</span>}
        </div>
      </ConfirmDialog>
    </>
  );

  function openDecision(next: Decision) {
    setNotes("");
    setDialogError("");
    setDecision(next);
  }
}

function getMediaReferences(value: unknown): ProviderMediaRef[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item): ProviderMediaRef | null => {
      if (typeof item === "string" && item.startsWith("http")) return { url: item };
      if (item && typeof item === "object" && "url" in item) {
        const record = item as Record<string, unknown>;
        if (typeof record.url !== "string") return null;
        return {
          url: record.url,
          publicId: typeof record.publicId === "string" ? record.publicId : undefined,
          width: typeof record.width === "number" ? record.width : undefined,
          height: typeof record.height === "number" ? record.height : undefined,
        };
      }
      return null;
    })
    .filter((item): item is ProviderMediaRef => item !== null);
}

function buildMapsUrl(lat: string | null, lon: string | null): string | null {
  if (!lat || !lon) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lon}`)}`;
}

function decisionLabel(decision: string): string {
  const labels: Record<string, string> = {
    APPROVE: "Profil approuvé",
    REJECT: "Candidature refusée",
    SUSPEND: "Profil suspendu",
    REACTIVATE: "Profil réactivé",
  };
  return labels[decision] ?? decision;
}

function SectionHead({
  title,
  icon,
  variant,
}: {
  title: string;
  icon: ReactNode;
  variant?: "decision";
}) {
  return (
    <header className={variant === "decision" ? "provider-section-head provider-section-head--decision" : "provider-section-head"}>
      <span className="section-head-icon" aria-hidden="true">
        {icon}
      </span>
      <h2>{title}</h2>
    </header>
  );
}

function EmptyPanel({ icon, message }: { icon: ReactNode; message: string }) {
  return (
    <div className="empty-state-card panel-empty">
      <span className="empty-state-card-icon" aria-hidden="true">
        {icon}
      </span>
      <p>{message}</p>
    </div>
  );
}

function StatChunk({ label, value }: { label: string; value: string }) {
  return (
    <div className="provider-stat-copy">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function InfoItem({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="info-item info-item--card">
      <span className="info-item-icon" aria-hidden="true">
        {icon}
      </span>
      <div className="info-item-copy">
        <span className="info-item-label">{label}</span>
        <span className="info-item-value">{value || "—"}</span>
      </div>
    </div>
  );
}
