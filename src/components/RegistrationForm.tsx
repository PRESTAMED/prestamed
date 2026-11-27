"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type FieldName = "firstName" | "lastName" | "email" | "company" | "jobFunction";
type FieldErrors = Partial<Record<FieldName, string>>;

const LABELS: Record<FieldName, string> = {
  firstName: "Prénom",
  lastName: "Nom",
  email: "E-mail professionnel",
  company: "Entreprise",
  jobFunction: "Fonction",
};

export interface RegistrationFormProps {
  slug: string;
  action: string;
  formToken: string;
  functionOptions: readonly string[];
  privacyText: string;
  privacyPolicyUrl: string | null;
  marketingLabel: string;
  /** Paramètres UTM déjà filtrés côté serveur (vide si non autorisé). */
  utm: Record<string, string>;
  /** Message d'erreur issu d'une soumission sans JavaScript (?erreur=…). */
  initialError: string | null;
}

export function RegistrationForm(props: RegistrationFormProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [globalError, setGlobalError] = useState<string | null>(props.initialError);
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (globalError || Object.keys(fieldErrors).length) summaryRef.current?.focus();
  }, [globalError, fieldErrors]);

  function clientValidate(form: HTMLFormElement): FieldErrors {
    const errs: FieldErrors = {};
    const get = (n: string) => (form.elements.namedItem(n) as HTMLInputElement | null)?.value.trim() ?? "";
    if (!get("firstName")) errs.firstName = "Le champ « Prénom » est obligatoire.";
    if (!get("lastName")) errs.lastName = "Le champ « Nom » est obligatoire.";
    const email = get("email");
    if (!email) errs.email = "L'adresse e-mail professionnelle est obligatoire.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
      errs.email = "Merci de saisir une adresse e-mail valide, par exemple prenom.nom@entreprise.fr.";
    if (!get("company")) errs.company = "Le champ « Entreprise » est obligatoire.";
    return errs;
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    const form = e.currentTarget;
    const errs = clientValidate(form);
    setFieldErrors(errs);
    if (Object.keys(errs).length) {
      setGlobalError("Le formulaire contient des erreurs. Merci de les corriger.");
      return;
    }
    setGlobalError(null);
    setSubmitting(true);
    const data = Object.fromEntries(new FormData(form).entries());
    const marketing = (form.elements.namedItem("marketingOptIn") as HTMLInputElement | null)?.checked ?? false;
    try {
      const res = await fetch(props.action, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...data, marketingOptIn: marketing }),
      });
      const json = (await res.json().catch(() => null)) as
        | { ok: true; redirectTo: string }
        | { ok: false; message?: string; fieldErrors?: FieldErrors }
        | null;
      if (res.ok && json && json.ok) {
        router.push(json.redirectTo);
        return; // on conserve l'état « envoi en cours » pendant la navigation
      }
      setFieldErrors((json && !json.ok && json.fieldErrors) || {});
      setGlobalError(
        (json && !json.ok && json.message) ||
          "Votre inscription n'a pas pu être enregistrée. Merci de réessayer dans quelques instants.",
      );
    } catch {
      setGlobalError("Connexion impossible. Vérifiez votre accès à Internet, puis réessayez. Votre inscription n'a pas été enregistrée.");
    }
    setSubmitting(false);
  }

  const errorEntries = Object.entries(fieldErrors) as [FieldName, string][];
  const describedBy = (n: FieldName, hint?: string) =>
    [fieldErrors[n] ? `${n}-error` : null, hint].filter(Boolean).join(" ") || undefined;

  return (
    <form method="post" action={props.action} onSubmit={onSubmit} noValidate aria-describedby="form-required-note">
      <div ref={summaryRef} tabIndex={-1} aria-live="assertive">
        {globalError && (
          <div className="alert alert--error" role="alert">
            <strong>{globalError}</strong>
            {errorEntries.length > 0 && (
              <ul>
                {errorEntries.map(([name, msg]) => (
                  <li key={name}>
                    <a href={`#f-${name}`}>{msg}</a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <p id="form-required-note" className="field__hint">
        Tous les champs sont obligatoires, sauf mention contraire.
      </p>

      <div className="field-row">
        <Field name="firstName" label={LABELS.firstName} autoComplete="given-name" error={fieldErrors.firstName} describedBy={describedBy("firstName")} />
        <Field name="lastName" label={LABELS.lastName} autoComplete="family-name" error={fieldErrors.lastName} describedBy={describedBy("lastName")} />
      </div>
      <Field
        name="email"
        type="email"
        label={LABELS.email}
        autoComplete="email"
        inputMode="email"
        error={fieldErrors.email}
        describedBy={describedBy("email", "email-hint")}
        hint="Le lien de connexion vous sera envoyé à cette adresse."
      />
      <Field name="company" label={LABELS.company} autoComplete="organization" error={fieldErrors.company} describedBy={describedBy("company")} />

      <div className="field">
        <label htmlFor="f-jobFunction">
          {LABELS.jobFunction} <span className="optional">(facultatif)</span>
        </label>
        <select
          id="f-jobFunction"
          name="jobFunction"
          defaultValue=""
          aria-invalid={fieldErrors.jobFunction ? true : undefined}
          aria-describedby={describedBy("jobFunction")}
        >
          <option value="">Sélectionnez votre fonction</option>
          {props.functionOptions.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        {fieldErrors.jobFunction && (
          <p id="jobFunction-error" className="field__error">
            {fieldErrors.jobFunction}
          </p>
        )}
      </div>

      <label className="checkbox">
        <input type="checkbox" name="marketingOptIn" value="true" />
        <span>
          <span className="optional">(Facultatif)</span> {props.marketingLabel}
        </span>
      </label>

      {/* Champ piège anti-robot : invisible et ignoré par les technologies d'assistance. */}
      <div className="hp-field" aria-hidden="true">
        <label htmlFor="f-website">Ne pas remplir ce champ</label>
        <input id="f-website" type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>
      <input type="hidden" name="formToken" value={props.formToken} />
      {Object.entries(props.utm).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}

      <button type="submit" className="btn btn--block" disabled={submitting} aria-disabled={submitting}>
        {submitting ? "Inscription en cours…" : "Je m’inscris au webinaire"}
      </button>

      <p className="privacy-notice">
        {props.privacyText}{" "}
        {props.privacyPolicyUrl ? (
          <a href={props.privacyPolicyUrl} target="_blank" rel="noopener">
            Politique de confidentialité
          </a>
        ) : (
          <a href="/mentions-legales#confidentialite">En savoir plus</a>
        )}
      </p>
    </form>
  );
}

function Field(props: {
  name: FieldName;
  label: string;
  type?: string;
  autoComplete: string;
  inputMode?: "email" | "text";
  error?: string;
  describedBy?: string;
  hint?: string;
}) {
  const id = `f-${props.name}`;
  return (
    <div className="field">
      <label htmlFor={id}>{props.label}</label>
      <input
        id={id}
        name={props.name}
        type={props.type ?? "text"}
        autoComplete={props.autoComplete}
        inputMode={props.inputMode}
        required
        aria-required="true"
        maxLength={props.name === "email" ? 254 : props.name === "company" ? 120 : 80}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={props.describedBy}
      />
      {props.hint && (
        <p id={`${props.name}-hint`} className="field__hint">
          {props.hint}
        </p>
      )}
      {props.error && (
        <p id={`${props.name}-error`} className="field__error">
          {props.error}
        </p>
      )}
    </div>
  );
}
