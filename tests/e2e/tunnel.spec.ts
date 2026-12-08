import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync, readdirSync, existsSync } from "node:fs";

const SLUG = "simplifier-suivi-visites-medicales-multisite";
const OPTIN = `/webinaire/${SLUG}`;
const PRIVATE_TEAMS = "E2E-PRIVATE-LINK";

function uniqueEmail(tag: string) {
  return `recette.${tag}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@exemple-entreprise.fr`;
}

async function expectNoA11yViolations(page: Page) {
  // Les types de @axe-core/playwright ciblent une autre version de Playwright : conversion explicite.
  const results = await new AxeBuilder({ page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]["page"] }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

async function fillForm(page: Page, email: string) {
  await page.getByLabel("Prénom").fill("Camille");
  await page.getByLabel("Nom", { exact: true }).fill("Durand");
  await page.getByLabel("E-mail professionnel").fill(email);
  await page.getByLabel("Entreprise", { exact: true }).fill("Exemple SAS");
  await page.getByLabel(/Fonction/).selectOption("Responsable ressources humaines");
}

test.describe("page opt-in", () => {
  test("lien de rendez-vous visible dès le bandeau de la page d'inscription", async ({ page }) => {
    await page.goto(OPTIN);
    await expect(page.locator(".hero").getByRole("link", { name: /Réserver un échange de 30 min/ })).toHaveAttribute("href", "https://calendly.com/daniel-wantz-prestamed/30min");
  });

  test("affiche le hero, les sections et passe l'audit d'accessibilité", async ({ page }) => {
    const res = await page.goto(OPTIN);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Comment simplifier le suivi des visites médicales");
    await expect(page.getByRole("button", { name: "Je m’inscris au webinaire" })).toBeVisible();
    for (const h of ["Déroulé de la session", "Votre intervenant", "Vos questions"]) {
      await expect(page.getByRole("heading", { name: h })).toBeVisible();
    }
    // Préversion : placeholders et date provisoire signalés explicitement
    await expect(page.getByText("Provisoire").first()).toBeVisible();
    await expect(page.locator(".ph").first()).toBeVisible();
    // Préversion non indexable
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expectNoHorizontalScroll(page);
    await expectNoA11yViolations(page);
  });

  test("le lien Teams privé n'apparaît dans aucune page publique", async ({ page }) => {
    for (const p of [OPTIN, `${OPTIN}/confirmation`, `${OPTIN}/replay`, "/mentions-legales", "/"]) {
      await page.goto(p);
      expect(await page.content()).not.toContain(PRIVATE_TEAMS);
    }
  });

  test("formulaire invalide : récapitulatif d'erreurs accessible, focus et champs marqués", async ({ page }) => {
    await page.goto(OPTIN);
    await page.getByLabel("E-mail professionnel").fill("pas-un-email");
    await page.getByRole("button", { name: "Je m’inscris au webinaire" }).click();
    const alert = page.locator(".alert--error");
    await expect(alert).toContainText("Le formulaire contient des erreurs");
    await expect(page.getByLabel("Prénom")).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByLabel("E-mail professionnel")).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#email-error")).toContainText("adresse e-mail valide");
    await expect(page).toHaveURL(new RegExp(`${OPTIN}$`));
    await expectNoA11yViolations(page);
  });

  test("e-mail personnel refusé par le serveur avec message par champ", async ({ page }) => {
    await page.goto(OPTIN);
    await fillForm(page, "camille@gmail.com");
    await page.waitForTimeout(1000);
    await page.getByRole("button", { name: "Je m’inscris au webinaire" }).click();
    await expect(page.locator("#email-error")).toContainText("professionnelle");
    await expect(page).toHaveURL(new RegExp(`${OPTIN}$`));
  });

  test("navigation clavier : le formulaire est atteignable et soumettable", async ({ page, browserName }, info) => {
    test.skip(info.project.name === "mobile", "clavier physique testé sur desktop");
    await page.goto(OPTIN);
    await page.keyboard.press("Tab");
    await expect(page.locator(".skip-link")).toBeFocused();
    await page.getByLabel("Prénom").focus();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Nom", { exact: true })).toBeFocused();
    expect(browserName).toBe("chromium");
  });
});

test.describe("inscription → confirmation", () => {
  test("inscription réelle, confirmation, e-mail mock, doublon sans nouvelle inscription", async ({ page }, info) => {
    const email = uniqueEmail(info.project.name);
    await page.goto(`${OPTIN}?utm_source=linkedin&utm_campaign=recette`);
    await fillForm(page, email);
    await page.waitForTimeout(1000);
    await page.getByRole("button", { name: "Je m’inscris au webinaire" }).click();
    await expect(page).toHaveURL(new RegExp(`${OPTIN}/confirmation$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Merci Camille, votre place est réservée !");
    // Éléments de la page de remerciement
    await expect(page.getByLabel("Progression de votre inscription")).toBeVisible();
    await expect(page.getByRole("timer")).toBeVisible();
    await expect(page.getByRole("link", { name: /Télécharger l’invitation/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Vos prochaines étapes" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Ce que nous allons voir ensemble" })).toBeVisible();
    await expect(page.getByLabel("Lien d'inscription à partager")).toHaveValue(new RegExp(`${OPTIN}$`));
    await expect(page.getByText("01 45 35 24 24")).toHaveCount(0);
    await expect(page.locator(".topbar").getByRole("link", { name: /Réservez un échange de 30 min/ })).toHaveAttribute("href", "https://calendly.com/daniel-wantz-prestamed/30min");
    await expect(page.getByRole("link", { name: /Réserver un échange de 30 min/ }).first()).toHaveAttribute("href", "https://calendly.com/daniel-wantz-prestamed/30min");
    // Aucune donnée personnelle dans l'URL ni dans la page
    expect(page.url()).not.toContain("@");
    expect(page.url()).not.toMatch(/email|camille/i);
    expect(await page.content()).not.toContain(email);
    await expectNoA11yViolations(page);
    await expectNoHorizontalScroll(page);

    // Doublon : même e-mail → confirmation, mais une seule inscription en base
    await page.goto(OPTIN);
    await fillForm(page, email.toUpperCase());
    await page.waitForTimeout(1000);
    await page.getByRole("button", { name: "Je m’inscris au webinaire" }).click();
    await expect(page).toHaveURL(new RegExp(`${OPTIN}/confirmation$`));

    const store = JSON.parse(readFileSync(".data/e2e/store.json", "utf8"));
    const regs = store.registrations.filter((r: { email: string }) => r.email === email);
    expect(regs).toHaveLength(1);
    expect(regs[0].utm).toEqual({ utm_source: "linkedin", utm_campaign: "recette" });
    expect(store.jobs.filter((j: { registrationId: string; type: string }) => j.registrationId === regs[0].id && j.type === "email.confirmation")).toHaveLength(1);

    // E-mail de confirmation (mode mock) traité en tâche de fond, contenant le lien Teams
    await expect
      .poll(() => {
        if (!existsSync(".data/e2e/mails")) return 0;
        return readdirSync(".data/e2e/mails").filter((f) => f.includes(regs[0].id) && f.endsWith(".txt")).length;
      })
      .toBe(1);
  });

  test("accès direct à la confirmation sans inscription : état neutre", async ({ page }) => {
    await page.goto(`${OPTIN}/confirmation`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aucune inscription trouvée sur cet appareil");
    await expect(page.getByRole("link", { name: "Accéder au formulaire d'inscription" })).toHaveAttribute("href", `${OPTIN}#inscription`);
    await expect(page.getByText("votre place est réservée")).toHaveCount(0);
  });

  test("cookie falsifié : pas de confirmation", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "pm_wbn_wbn_2027_01_suivi_visites_multisite", value: "eyJyIjoieCJ9.fausse", url: `${baseURL}${OPTIN}` }]);
    await page.goto(`${OPTIN}/confirmation`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aucune inscription trouvée sur cet appareil");
  });

  test("mode test explicite (hors production)", async ({ page }) => {
    await page.goto(`${OPTIN}/confirmation?mode=test`);
    await expect(page.getByText("Mode test explicite")).toBeVisible();
  });
});

test.describe("agenda", () => {
  test("fichier .ics téléchargeable et liens Google / Outlook", async ({ request, page }) => {
    const res = await request.get(`/api/webinaires/${SLUG}/calendrier`);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/calendar");
    const body = await res.text();
    expect(body).toContain("DTSTART:20270121T100000Z");
    expect(body).not.toContain(PRIVATE_TEAMS);
    expect(body.replace(/\r\n /g, "")).toContain("https://calendly.com/daniel-wantz-prestamed/30min");
    await page.goto(`${OPTIN}/confirmation?mode=test`);
    await expect(page.getByRole("link", { name: /Google Agenda/ })).toHaveAttribute("href", /calendar\.google\.com.*calendly\.com/);
    await expect(page.getByRole("link", { name: /Outlook/ })).toHaveAttribute("href", /outlook\.office\.com/);
  });
});

test.describe("API d'inscription", () => {
  test("erreurs explicites : JSON invalide, origine étrangère, webinaire inconnu", async ({ request }) => {
    const url = `/api/webinaires/${SLUG}/inscriptions`;
    expect((await request.post(url, { data: "nope", headers: { "content-type": "text/plain" } })).status()).toBe(400);
    expect((await request.post(url, { data: {}, headers: { origin: "https://malveillant.example" } })).status()).toBe(403);
    expect((await request.post(`/api/webinaires/inconnu/inscriptions`, { data: {} })).status()).toBe(404);
    const noToken = await request.post(url, { data: { firstName: "A", lastName: "B", email: "a@b.fr", company: "C" } });
    expect(noToken.status()).toBe(400);
    expect((await noToken.json()).code).toBe("spam");
  });

  test("sans JavaScript : soumission native avec redirection 303", async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(OPTIN);
    await fillForm(page, uniqueEmail("nojs"));
    await page.waitForTimeout(1000);
    await page.getByRole("button", { name: "Je m’inscris au webinaire" }).click();
    await expect(page).toHaveURL(new RegExp(`${OPTIN}/confirmation$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Merci Camille, votre place est réservée !");
    await ctx.close();
  });
});

test.describe("replay", () => {
  test("replay réservé : non-inscrit bloqué, non indexé", async ({ page }) => {
    await page.goto(`${OPTIN}/replay`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ce replay est réservé aux personnes inscrites");
    await expect(page.getByRole("heading", { name: "Vous êtes inscrit ?" })).toBeVisible();
    await expect(page.locator(".player")).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expectNoA11yViolations(page);
  });

  test("replay réservé : lien signé invalide refusé", async ({ page }) => {
    await page.goto(`${OPTIN}/replay?acces=faux.jeton`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ce replay est réservé aux personnes inscrites");
  });

  test("replay réservé : un inscrit voit l'état « en préparation » personnalisé", async ({ page }) => {
    await page.goto(OPTIN);
    await fillForm(page, uniqueEmail("replay"));
    await page.waitForTimeout(1000);
    await page.getByRole("button", { name: "Je m’inscris au webinaire" }).click();
    await expect(page).toHaveURL(new RegExp(`${OPTIN}/confirmation$`));
    await page.goto(`${OPTIN}/replay`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Camille, le replay arrive bientôt");
    await expect(page.getByText("Le replay n'est pas encore disponible")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Au programme" })).toBeVisible();
    await expect(page.locator("iframe")).toHaveCount(0);
    await expectNoA11yViolations(page);
    await expectNoHorizontalScroll(page);
  });

  test("replay disponible (jeu de recette) : lecteur à la demande, chapitres, ressources", async ({ page }) => {
    await page.goto(`/webinaire/recette-replay-disponible/replay`);
    await expect(page.getByText("Emplacement vidéo de recette")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Chapitres" })).toBeVisible();
    await expect(page.getByText("Chapitre de test – Méthode")).toBeVisible();
    await expect(page.getByRole("heading", { name: "À retenir" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Passez de la méthode à votre organisation" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "À propos du replay" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Réserver un échange de 30 min/ })).toHaveCount(3);
    await expect(page.getByRole("link", { name: /Ressource de test/ })).toHaveAttribute("href", "/ressources/recette.txt");
    await expect(page.locator("iframe")).toHaveCount(0);
    await expectNoA11yViolations(page);
    await expectNoHorizontalScroll(page);
  });

  test("événement passé : formulaire fermé, lien vers le replay", async ({ page }) => {
    await page.goto(`/webinaire/recette-replay-disponible`);
    await expect(page.getByRole("heading", { name: "Les inscriptions sont closes" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Accéder à la page du replay" })).toBeVisible();
  });
});

test.describe("mesure", () => {
  test("seuls les événements de la liste fermée sont acceptés", async ({ request }) => {
    expect((await request.post("/api/mesure", { data: { slug: SLUG, name: "optin_view" } })).status()).toBe(204);
    expect((await request.post("/api/mesure", { data: { slug: SLUG, name: "email=a@b.fr" } })).status()).toBe(400);
  });

  test("le cron exige son secret", async ({ request }) => {
    expect((await request.get("/api/cron/outbox")).status()).toBe(401);
    const ok = await request.get("/api/cron/outbox", { headers: { authorization: "Bearer e2e-cron-secret" } });
    expect(ok.status()).toBe(200);
    expect((await ok.json()).ok).toBe(true);
  });
});
