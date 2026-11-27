import { describe, expect, it } from "vitest";
import { registrationSchema, sanitizeUtm } from "@/lib/validation";

const schema = registrationSchema({ requireProfessionalEmail: true });
const valid = { firstName: "Camille", lastName: "Durand-Lefèvre", email: "Camille.Durand@Exemple-Entreprise.fr", company: "Exemple SAS" };

describe("validation du formulaire", () => {
  it("accepte un formulaire valide et normalise l'e-mail", () => {
    const r = schema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.email).toBe("camille.durand@exemple-entreprise.fr");
      expect(r.data.jobFunction).toBeNull();
      expect(r.data.marketingOptIn).toBe(false);
    }
  });

  it("refuse les champs obligatoires vides avec des messages en français", () => {
    const r = schema.safeParse({ firstName: "", lastName: " ", email: "", company: "" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const msgs = r.error.issues.map((i) => i.message).join(" | ");
      expect(msgs).toContain("Prénom");
      expect(msgs).toContain("e-mail professionnelle est obligatoire");
    }
  });

  it("refuse un e-mail mal formé", () => {
    expect(schema.safeParse({ ...valid, email: "pas-un-email" }).success).toBe(false);
  });

  it("refuse une messagerie grand public si l'e-mail professionnel est exigé", () => {
    const r = schema.safeParse({ ...valid, email: "camille@gmail.com" });
    expect(r.success).toBe(false);
    expect(registrationSchema({ requireProfessionalEmail: false }).safeParse({ ...valid, email: "camille@gmail.com" }).success).toBe(true);
  });

  it("refuse les caractères dangereux et les fonctions hors liste", () => {
    expect(schema.safeParse({ ...valid, firstName: "<script>" }).success).toBe(false);
    expect(schema.safeParse({ ...valid, company: "ACME <b>" }).success).toBe(false);
    expect(schema.safeParse({ ...valid, jobFunction: "Médecin du travail – infos santé" }).success).toBe(false);
    expect(schema.safeParse({ ...valid, jobFunction: "Direction générale" }).success).toBe(true);
  });

  it("interprète le consentement marketing uniquement s'il est explicite", () => {
    const yes = schema.safeParse({ ...valid, marketingOptIn: "true" });
    const no = schema.safeParse({ ...valid });
    expect(yes.success && yes.data.marketingOptIn).toBe(true);
    expect(no.success && no.data.marketingOptIn).toBe(false);
  });

  it("filtre les UTM et rejette toute valeur ressemblant à un e-mail", () => {
    const utm = sanitizeUtm({ utm_source: "linkedin", utm_campaign: "jean@exemple.fr", utm_medium: "<x>social", other: "x" });
    expect(utm).toEqual({ utm_source: "linkedin", utm_medium: "xsocial" });
  });
});
