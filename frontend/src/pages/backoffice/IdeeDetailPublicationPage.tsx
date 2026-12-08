import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Editor } from '@tinymce/tinymce-react';
import { Calendar, Clock, Lightbulb } from 'lucide-react';
import { BoutonCouleur } from '@/components/ui/BoutonCouleur';
import { ChampSelect } from '@/components/ui/FormFields';
import type { Editor as TinyMCEEditor } from 'tinymce';
import { useCommunityId } from '@/lib/adminSession';
import {
  ideasService,
  promotionsService,
  publicationsService,
  ServiceError,
} from '@/lib/supabaseClient';
import type {
  PromotionRow,
  VIdeaRow,
  VPublicationRow,
} from '@/types/database';

function getDateParDefaut(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function extraireTexteBrut(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/ /gi, ' ')
    .trim();
}

export function IdeeDetailPublicationPage() {
  const navigate = useNavigate();
  const communityId = useCommunityId();
  const { id } = useParams<{ id?: string }>();
  const estModeCreation = !id || id === 'nouvelle';
  const [searchParams] = useSearchParams();
  const dateParam = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.get('date') ?? '')
    ? (searchParams.get('date') as string)
    : null;

  const [idee, setIdee] = useState<VIdeaRow | null>(null);
  const [pubExistante, setPubExistante] = useState<VPublicationRow | null>(
    null,
  );
  const [promotions, setPromotions] = useState<PromotionRow[]>([]);
  const [promotionId, setPromotionId] = useState<string>('');

  const [theme, setTheme] = useState('');
  const [description, setDescription] = useState('');
  const [datePublication, setDatePublication] = useState(
    () => dateParam ?? getDateParDefaut(),
  );
  const [heurePublication, setHeurePublication] = useState('11:45');

  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    let actif = true;

    async function chargerDonnees() {
      setChargement(true);
      setErreur(null);

      try {
        const promos = await promotionsService.listByCommunity(
          communityId,
          true,
        );
        if (!actif) return;
        setPromotions(promos);
        if (promos.length > 0) {
          setPromotionId((prev) => prev || String(promos[0].id));
        }

        if (estModeCreation || !id) {
          setIdee(null);
          setPubExistante(null);
          setTheme('');
          setDescription('');
          setDatePublication(dateParam ?? getDateParDefaut());
          setHeurePublication('11:45');
          return;
        }

        const [dataIdee, pub] = await Promise.all([
          ideasService.getById(id),
          publicationsService.getByIdeaId(id),
        ]);

        if (!actif) return;

        if (!dataIdee) {
          setErreur('Idée introuvable.');
          return;
        }

        setIdee(dataIdee);
        setPubExistante(pub);
        setTheme(pub?.title ?? dataIdee.theme);
        setDescription(dataIdee.description);

        if (!pub && dateParam) setDatePublication(dateParam);

        if (pub?.scheduled_at) {
          const dt = new Date(pub.scheduled_at);
          if (!Number.isNaN(dt.getTime())) {
            const y = dt.getFullYear();
            const m = String(dt.getMonth() + 1).padStart(2, '0');
            const d = String(dt.getDate()).padStart(2, '0');
            const hh = String(dt.getHours()).padStart(2, '0');
            const mm = String(dt.getMinutes()).padStart(2, '0');
            setDatePublication(`${y}-${m}-${d}`);
            setHeurePublication(`${hh}:${mm}`);
          }
        }
      } catch (err) {
        if (!actif) return;
        setErreur(
          err instanceof ServiceError
            ? err.message
            : 'Erreur lors du chargement.',
        );
      } finally {
        if (actif) setChargement(false);
      }
    }

    void chargerDonnees();

    return () => {
      actif = false;
    };
  }, [communityId, estModeCreation, id, dateParam]);

  const handleNouvelAjout = () => {
    setErreur(null);
    setIdee(null);
    setPubExistante(null);
    setTheme('');
    setDescription('');
    setDatePublication(getDateParDefaut());
    setHeurePublication('11:45');
    if (promotions.length > 0) {
      setPromotionId(String(promotions[0].id));
    }
    navigate('/admin/idees/nouvelle');
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setErreur(null);
    setEnregistrement(true);

    try {
      const scheduledIso = new Date(
        `${datePublication}T${heurePublication}:00`,
      ).toISOString();
      const titrePropre = theme.trim();
      const descriptionPropre = description.trim();

      if (!titrePropre) {
        throw new ServiceError('Le thème est requis.', 'VALIDATION');
      }
      if (!extraireTexteBrut(descriptionPropre)) {
        throw new ServiceError('La description est requise.', 'VALIDATION');
      }

      if (idee) {
        if (pubExistante && pubExistante.version !== undefined) {
          await publicationsService.update(
            pubExistante.id,
            pubExistante.version,
            {
              title: titrePropre,
              scheduled_at: scheduledIso,
            },
          );
        } else {
          if (idee.status_code === 'nouvelle') {
            await ideasService.retenir(idee.id, idee.version);
          }
          await publicationsService.create({
            community_id: communityId,
            idea_id: idee.id,
            title: titrePropre,
            scheduled_at: scheduledIso,
          });
        }
      } else {
        const promoChoisie = Number(promotionId) || promotions[0]?.id;
        if (!promoChoisie) {
          throw new ServiceError(
            'Veuillez sélectionner une promotion.',
            'VALIDATION',
          );
        }

        await publicationsService.createWithNewIdea({
          community_id: communityId,
          promotion_id: promoChoisie,
          theme: titrePropre,
          description: descriptionPropre,
          title: titrePropre,
          scheduled_at: scheduledIso,
        });
      }

      navigate('/calendrier');
    } catch (err) {
      setErreur(
        err instanceof ServiceError
          ? err.message
          : 'Impossible d’enregistrer la publication.',
      );
    } finally {
      setEnregistrement(false);
    }
  };

  return (
    <div className="w-full max-w-4xl">
      {/* En-tête : icône + titre à gauche, + Insérer à droite */}
      <header className="flex flex-wrap items-center justify-between gap-4 mb-7">
        <div className="flex items-center gap-3.5">
          <Lightbulb
            className="w-10 h-10 text-brand-accent shrink-0"
            aria-hidden="true"
          />
          <h1 className="font-title text-4xl sm:text-5xl font-normal text-brand-primary leading-none">
            Idées détail
          </h1>
        </div>

        <BoutonCouleur
          couleur="#78B72A"
          apparence="solid"
          type="button"
          onClick={handleNouvelAjout}
          disabled={chargement || enregistrement}
          className="rounded-xl px-6 py-2.5 text-base font-medium gap-2"
        >
          <span aria-hidden="true">+</span>
          <span>Insérer</span>
        </BoutonCouleur>
      </header>

      {erreur ? (
        <div
          role="alert"
          className="mb-6 rounded-xl bg-reject px-4 py-3 text-sm font-medium text-[#991B1B]"
        >
          {erreur}
        </div>
      ) : null}

      {chargement ? (
        <p className="text-sm text-brand-primary/70 py-8">
          Chargement des détails...
        </p>
      ) : (
        <form
          id="form-detail-publication"
          onSubmit={handleSubmit}
          className="flex flex-col gap-6"
        >
          {/* Thème (et Promotion en mode création libre) */}
          <div className="flex flex-wrap items-end gap-6">
            <div className="flex flex-col gap-2">
              <label
                htmlFor="detail-theme"
                className="font-sans text-lg font-semibold text-brand-primary leading-tight"
              >
                Thème
              </label>
              <input
                id="detail-theme"
                type="text"
                placeholder="Ex. : astuces d’études"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                required
                className="w-fit min-w-[180px] max-w-xs rounded-xl border-[1.5px] border-brand-primary bg-white px-4 py-2.5 font-sans text-sm text-brand-primary placeholder:text-brand-primary/50 focus:outline-none focus:ring-2 focus:ring-brand-hover"
              />
            </div>

            {!idee ? (
              <div className="w-48">
                <ChampSelect
                  id="detail-promotion"
                  label="Promotion"
                  value={promotionId}
                  onChange={(e) => setPromotionId(e.target.value)}
                  options={promotions.map((p) => ({
                    value: String(p.id),
                    label: p.code,
                  }))}
                  required
                />
              </div>
            ) : null}
          </div>

          {/* Description avec éditeur TinyMCE dans le cadre bleu */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="detail-description-editor"
              className="font-sans text-lg font-semibold text-brand-primary leading-tight"
            >
              Description
            </label>

            <div className="w-full rounded-2xl border-[1.5px] border-brand-primary overflow-hidden bg-white focus-within:ring-2 focus-within:ring-brand-hover [&_.tox-tinymce]:!border-0">
              <Editor
                licenseKey= 'gpl'
                id="detail-description-editor"
                tinymceScriptSrc="/tinymce/tinymce.min.js"
                value={description || ''}
                onEditorChange={(content) => setDescription(content)}
                init={{
                  height: 180,
                  menubar: false,
                  branding: false,
                  statusbar: false,
                  content_style:
                    "body { font-family: system-ui, 'Segoe UI', Roboto, sans-serif; font-size: 14px; line-height: 1.55; color: #283D90; margin: 10px 14px; }",
                  plugins:
                    'anchor autolink charmap codesample emoticons image link lists media searchreplace table visualblocks wordcount',
                  toolbar:
                    'undo redo | blocks | bold italic | link | numlist bullist | removeformat',
                  relative_urls: false,
                  paste_data_images: false,
                  image_uploadtab: false,
                  setup: (editor : TinyMCEEditor) => {
                    editor.on('drop', (e : DragEvent) => {
                      const files = Array.from(e.dataTransfer?.files ?? []);
                      if (files.length === 0) return;
                      e.preventDefault();
                    });
                    editor.on('paste', (e : ClipboardEvent) => {
                      const cd = e.clipboardData;
                      if (!cd || cd.files.length === 0) return;
                      if (
                        cd.types.includes('text/html') ||
                        cd.types.includes('text/plain')
                      ) {
                        return;
                      }
                      e.preventDefault();
                    });
                  },
                }}
              />
            </div>
          </div>

          {/* Date de publication + Heure alignés à gauche */}
          <div className="flex flex-wrap items-end gap-6">
            <div className="flex flex-col gap-2">
              <label
                htmlFor="date-publication"
                className="font-sans text-lg font-semibold text-brand-primary leading-tight"
              >
                Date de publication
              </label>
              <div className="relative w-fit">
                <Calendar
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-primary"
                  aria-hidden="true"
                />
                <input
                  id="date-publication"
                  type="date"
                  value={datePublication}
                  onChange={(e) => setDatePublication(e.target.value)}
                  required
                  className="w-fit rounded-xl border-[1.5px] border-brand-primary bg-white pl-10 pr-3.5 py-2.5 font-sans text-sm text-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-hover"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="heure-publication"
                className="font-sans text-lg font-semibold text-brand-primary leading-tight"
              >
                Heure
              </label>
              <div className="relative w-fit">
                <Clock
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-primary"
                  aria-hidden="true"
                />
                <input
                  id="heure-publication"
                  type="time"
                  value={heurePublication}
                  onChange={(e) => setHeurePublication(e.target.value)}
                  required
                  className="w-fit rounded-xl border-[1.5px] border-brand-primary bg-white pl-10 pr-3.5 py-2.5 font-sans text-sm text-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-hover"
                />
              </div>
            </div>
          </div>

          {/* Boutons Annuler / Valider alignés à droite */}
          <div className="flex flex-wrap items-center justify-end gap-4 pt-6">
            <button
              type="button"
              onClick={() => navigate('/admin/idees')}
              className="rounded-xl border-[1.5px] border-brand-primary bg-white px-7 py-3 font-sans text-lg font-medium text-brand-primary hover:bg-brand-primary/5 transition-colors cursor-pointer"
            >
              Annuler
            </button>

            <button
              type="submit"
              disabled={enregistrement}
              className="rounded-xl border-[1.5px] border-brand-primary bg-brand-primary px-8 py-3 font-sans text-lg font-medium text-white hover:bg-brand-hover transition-colors cursor-pointer disabled:opacity-60"
            >
              {enregistrement ? 'Validation...' : 'Valider'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default IdeeDetailPublicationPage;