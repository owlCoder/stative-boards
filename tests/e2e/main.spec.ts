import { expect, test, type Browser, type Page } from "@playwright/test";
import { nextMessage, startFakeSmtp } from "../fake-smtp";

const run = Date.now();
const owner = { first: "Jovana", last: "Nikolić", email: `jovana-${run}@example.com` };
const guest = { first: "Marko", last: "Petrović", email: `marko-${run}@example.com` };
const password = "lozinka-za-test";

/** Saves a screenshot when SHOTS names a directory. */
async function shot(page: Page, name: string) {
  if (!process.env.SHOTS) return;
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
}

async function register(page: Page, user: typeof owner) {
  await page.getByLabel("Ime", { exact: true }).fill(user.first);
  await page.getByLabel("Prezime").fill(user.last);
  await page.getByLabel("Email adresa").fill(user.email);
  await page.getByLabel(/^Lozinka/).fill(password);
  await page.getByRole("button", { name: "Otvorite nalog" }).click();
}

const card = (page: Page, title: string) => page.getByRole("button", { name: new RegExp(title) }).filter({ visible: true });
const column = (page: Page, name: string) => page.getByRole("region", { name, exact: true }).filter({ visible: true });

async function newTask(page: Page, title: string) {
  await page.getByRole("button", { name: "Novi zadatak" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Naslov").fill(title);
  await dialog.getByRole("button", { name: "Kreiraj" }).click();
  await expect(dialog).toBeHidden();
  await expect(card(page, title)).toBeVisible();
}

async function drag(page: Page, from: ReturnType<typeof card>, to: ReturnType<typeof column>) {
  const a = (await from.boundingBox())!;
  const b = (await to.boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + 20);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 20, a.y + 30, { steps: 4 });
  await page.mouse.move(b.x + b.width / 2, b.y + 80, { steps: 12 });
  await page.mouse.up();
}

/** Our select: open it, then pick the option by its name. */
async function choose(page: Page, select: ReturnType<Page["getByRole"]>, option: string) {
  await select.click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

/** Our date picker: open it, step to the month, pick the day. */
async function pickDate(page: Page, field: ReturnType<Page["getByRole"]>, day: string) {
  await field.click();
  const cell = page.locator(`[data-date="${day}"]`);
  for (let step = 0; step < 3 && !(await cell.isVisible()); step += 1) {
    const shown = await page.locator("[data-date]").first().getAttribute("data-date");
    await page.getByRole("button", { name: day < shown! ? "Prethodni mesec" : "Sledeći mesec" }).click();
  }
  await cell.click();
  await expect(field).toHaveAttribute("data-value", day);
}

async function secondUser(browser: Browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  return context.newPage();
}

test("a team plans and runs a sprint", async ({ page, browser }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));

  await test.step("visitor is sent to sign in and registers", async () => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator('[data-status="done"]')).toBeVisible();
    await shot(page, "01-prijava");

    // The board on the sign-in screen can be tried out.
    const demoCard = page.getByRole("button", { name: /Urediti kolone table/ });
    const from = (await demoCard.boundingBox())!;
    const to = (await page.locator('[data-column="done"]').boundingBox())!;
    await page.mouse.move(from.x + 20, from.y + 20);
    await page.mouse.down();
    await page.mouse.move(from.x + 60, from.y + 30, { steps: 4 });
    await page.mouse.move(to.x + to.width / 2, to.y + 80, { steps: 12 });
    await page.mouse.up();
    await expect(page.getByText("Gotovo 2 od 4")).toBeVisible();

    await page.getByRole("combobox", { name: "Jezik" }).click();
    await shot(page, "01b-jezik");
    await page.keyboard.press("Escape");
    await page.getByRole("link", { name: "Otvorite nalog" }).click();
    await register(page, owner);
    await expect(page.getByRole("heading", { name: "Projekti", level: 1 })).toBeVisible();
  });

  await test.step("creates a project and tasks", async () => {
    await page.getByRole("button", { name: "Novi projekat" }).first().click();
    await page.getByRole("dialog").getByLabel("Naziv projekta").fill("Studentski servis");
    await page.getByRole("dialog").getByRole("button", { name: "Kreiraj" }).click();
    await expect(page).toHaveURL(/\/board$/);
    await expect(page.getByText("Nema aktivnog sprinta")).toBeVisible();
    await page.getByRole("link", { name: "Backlog" }).click();
    for (const title of ["Uvoz projekta", "Javni link table", "Izbor jezika"]) await newTask(page, title);
    await expect(page.getByText("SS-1", { exact: true })).toBeVisible();
    const filter = page.getByRole("searchbox", { name: "Pretraga backloga" });
    await filter.fill("javni");
    await expect(card(page, "Javni link table")).toBeVisible();
    await expect(card(page, "Izbor jezika")).toHaveCount(0);
    await filter.fill("");
    await shot(page, "02-backlog");

    await page.keyboard.press("Control+k");
    await page.getByRole("combobox", { name: "Pretraga", exact: true }).fill("javni");
    await expect(page.getByRole("option", { name: /Javni link table/ })).toBeVisible();
    await shot(page, "02b-pretraga");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  await test.step("starts a sprint", async () => {
    await page.getByRole("link", { name: "Sprintovi" }).click();
    await page.getByRole("button", { name: "Novi sprint" }).first().click();
    const dialog = page.getByRole("dialog");
    const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString("sv-SE");
    await pickDate(page, dialog.getByRole("button", { name: "Početak" }), day(-3));
    await pickDate(page, dialog.getByRole("button", { name: "Kraj" }), day(10));
    await dialog.getByRole("button", { name: "Kraj" }).click();
    await shot(page, "17-kalendar");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Kreiraj" }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole("link", { name: "Backlog" }).click();
    for (const key of ["SS-1", "SS-2", "SS-3"]) {
      await choose(page, page.getByRole("combobox", { name: `Dodaj u sprint: ${key}` }), "Sprint 1");
      await expect(page.getByLabel(`Dodaj u sprint: ${key}`)).toBeEnabled();
    }
    await page.getByRole("link", { name: "Sprintovi" }).click();
    await page.getByRole("button", { name: "Pokreni sprint" }).click();
    await expect(page.getByText("Aktivan", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Tabla" }).click();
    await expect(column(page, "Za rad").getByRole("button", { name: /Uvoz projekta/ })).toBeVisible();
  });

  await test.step("drags a card and the move is saved", async () => {
    const saved = page.waitForResponse((response) => response.request().method() === "POST", { timeout: 8_000 });
    await drag(page, card(page, "Uvoz projekta"), column(page, "U toku"));
    await expect(column(page, "U toku").getByRole("button", { name: /Uvoz projekta/ })).toBeVisible();
    const response = await saved;
    expect(response.ok()).toBe(true);
    await page.reload();
    await expect(column(page, "U toku").getByRole("button", { name: /Uvoz projekta/ })).toBeVisible();
  });

  await test.step("edits a task in the side panel", async () => {
    await card(page, "Uvoz projekta").click();
    const panel = page.getByRole("dialog");
    await panel.getByRole("combobox", { name: "Prioritet" }).click();
    await shot(page, "18-lista");
    await page.keyboard.press("Escape");
    await expect(panel).toBeVisible();
    await choose(page, panel.getByRole("combobox", { name: "Zadužena osoba" }), "Jovana Nikolić");
    await expect(page.getByText("Sačuvano")).toBeVisible();
    await panel.getByLabel("Procena (h)").fill("8");
    await panel.getByLabel("Procena (h)").blur();
    for (const step of ["Provera formata datoteke", "Prikaz pre uvoza"]) {
      await panel.getByLabel("Novi korak").fill(step);
      await panel.getByLabel("Novi korak").press("Enter");
      await expect(panel.getByRole("checkbox", { name: step })).toBeVisible();
    }
    await panel.getByRole("checkbox", { name: "Provera formata datoteke" }).click();
    await expect(panel.getByRole("checkbox", { name: "Provera formata datoteke" })).toHaveAttribute("aria-checked", "true");
    await expect(panel.getByText("1 od 2")).toBeVisible();
    await panel.getByLabel("Napišite komentar").fill("Proveriti i starije izvoze.");
    await panel.getByRole("button", { name: "Pošalji" }).click();
    await expect(panel.getByText("Proveriti i starije izvoze.")).toBeVisible();
    await shot(page, "03-zadatak");
  });

  await test.step("labels the task and attaches a picture", async () => {
    const panel = page.getByRole("dialog");
    await panel.getByRole("button", { name: "Dodajte oznaku" }).click();
    await page.getByLabel("Nova oznaka").fill("Uvoz");
    await page.getByRole("button", { name: "Narandžasta" }).click();
    await page.getByRole("button", { name: "Napravite i dodajte" }).click();
    await expect(page.getByRole("checkbox", { name: "Uvoz", exact: true })).toHaveAttribute("aria-checked", "true");
    await page.getByLabel("Nova oznaka").fill("Važno");
    await page.getByRole("button", { name: "Napravite i dodajte" }).click();
    await expect(page.getByRole("checkbox", { name: "Važno" })).toHaveAttribute("aria-checked", "true");
    await shot(page, "19-oznake");
    await page.keyboard.press("Escape");
    await expect(panel).toBeVisible();

    const picture = await page.screenshot({ clip: { x: 0, y: 0, width: 420, height: 280 } });
    await panel.locator('input[type="file"]').setInputFiles([
      { name: "snimak ekrana.png", mimeType: "image/png", buffer: picture },
      { name: "beleške.txt", mimeType: "text/plain", buffer: Buffer.from("Provera priloga.") },
    ]);
    await expect(panel.getByRole("link", { name: "Preuzmi: snimak ekrana.png" })).toBeVisible();
    await expect(panel.getByRole("link", { name: "Preuzmi: beleške.txt" })).toBeVisible();
    await expect(panel.getByRole("list").filter({ hasText: "beleške.txt" }).locator("img")).toHaveJSProperty("complete", true);
    await panel.getByRole("link", { name: "Preuzmi: beleške.txt" }).scrollIntoViewIfNeeded();
    await shot(page, "20-prilozi");

    // Files are private, and another site cannot upload with the visitor's session.
    const href = (await panel.getByRole("link", { name: "Preuzmi: beleške.txt" }).getAttribute("href"))!;
    const mine = await page.request.get(href);
    expect(mine.status()).toBe(200);
    expect(mine.headers()["content-disposition"]).toContain("attachment");
    expect(await mine.text()).toBe("Provera priloga.");
    const anonymous = await secondUser(browser);
    expect((await anonymous.request.get(href)).status()).toBe(404);
    await anonymous.context().close();
    const forged = await page.request.post("/api/attachments", { headers: { origin: "http://evil.example" }, multipart: { projectId: "x", storyId: "x" } });
    expect(forged.status()).toBe(403);
    await panel.getByRole("button", { name: "Zatvori" }).click();
    await shot(page, "04-tabla");
  });

  let invite = "";
  await test.step("invites a viewer", async () => {
    await page.getByRole("link", { name: "Podešavanja" }).click();
    await choose(page, page.getByRole("combobox", { name: "Uloga" }).last(), "Posmatrač");
    await page.getByRole("button", { name: "Napravi link" }).click();
    invite = await page.locator("input[readonly]").first().inputValue();
    expect(invite).toContain("/join/");
    await shot(page, "05-podesavanja");
  });

  const other = await secondUser(browser);
  await test.step("the viewer joins, sees the board and cannot edit", async () => {
    await other.goto(invite);
    await other.getByRole("link", { name: "Otvorite nalog" }).click();
    await register(other, guest);
    await other.getByRole("button", { name: "Pridruži se projektu" }).click();
    await expect(other).toHaveURL(/\/board$/);
    await expect(card(other, "Uvoz projekta")).toBeVisible();
    await expect(other.getByRole("button", { name: "Novi zadatak" })).toHaveCount(0);
    await card(other, "Uvoz projekta").click();
    await expect(other.getByRole("dialog").getByLabel("Zadužena osoba")).toBeDisabled();
    await expect(other.getByRole("dialog").getByRole("link", { name: "Preuzmi: beleške.txt" })).toBeVisible();
    await expect(other.getByRole("dialog").locator('input[type="file"]')).toHaveCount(0);
    await other.getByRole("dialog").getByLabel("Napišite komentar").fill("Na slici se ne vidi dugme za uvoz.");
    await other.getByRole("dialog").getByRole("button", { name: "Pošalji" }).click();
    await expect(other.getByRole("dialog").getByText("Na slici se ne vidi dugme za uvoz.")).toBeVisible();
    await other.getByRole("dialog").getByRole("button", { name: "Zatvori" }).click();
  });

  await test.step("the owner is told about the comment", async () => {
    const link = page.getByRole("link", { name: /^Obaveštenja/ });
    await link.click();
    await expect(page.getByRole("heading", { name: "Obaveštenja", level: 1 })).toBeVisible();
    await expect(link).toContainText("Nepročitanih: 1");
    await shot(page, "21-obavestenja");
    await page.getByRole("button", { name: /Marko Petrović piše komentar/ }).click();
    await expect(page.getByRole("dialog").getByText("Na slici se ne vidi dugme za uvoz.")).toBeVisible();
    await expect(link).not.toContainText("Nepročitanih");
    await page.getByRole("dialog").getByRole("button", { name: "Zatvori" }).click();
  });

  await test.step("changes reach the other browser without a reload", async () => {
    await page.getByRole("link", { name: "Tabla" }).click();
    await page.getByRole("button", { name: "Novi zadatak", exact: true }).click();
    await page.getByRole("dialog").getByLabel("Naslov").fill("Obaveštenja");
    await page.getByRole("dialog").getByRole("button", { name: "Kreiraj" }).click();
    await expect(card(other, "Obaveštenja")).toBeVisible();
  });

  await test.step("public link shows the board without an account", async () => {
    await page.getByRole("link", { name: "Podešavanja" }).click();
    await page.getByRole("button", { name: "Uključi link" }).click();
    const link = page.locator('input[readonly][value*="/board/"]');
    await expect(link).toBeVisible();
    const anonymous = await secondUser(browser);
    await anonymous.goto(await link.inputValue());
    await expect(anonymous.getByText("Javni prikaz, samo za čitanje")).toBeVisible();
    await expect(anonymous.getByText("Uvoz projekta")).toBeVisible();
    await anonymous.context().close();
  });

  await test.step("exports the project and imports it again", async () => {
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Izvezi JSON" }).click();
    const file = await (await download).path();
    await page.goto("/");
    await page.getByRole("button", { name: "Uvoz projekta" }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.locator('input[type="file"]').setInputFiles({
      name: "izvoz.json",
      mimeType: "application/json",
      buffer: (await import("node:fs")).readFileSync(file),
    });
    await expect(dialog.getByText(/zadataka 4/)).toBeVisible();
    await dialog.getByRole("button", { name: "Uvezi projekat" }).click();
    await expect(page).toHaveURL(/\/board$/);
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Studentski servis" })).toHaveCount(2);
    await shot(page, "06-projekti");
  });

  await test.step("another project tests this one", async () => {
    await page.goto("/");
    await page.getByRole("button", { name: "Novi projekat" }).first().click();
    await page.getByRole("dialog").getByLabel("Naziv projekta").fill("Mobilna aplikacija");
    await page.getByRole("dialog").getByRole("button", { name: "Kreiraj" }).click();
    await expect(page).toHaveURL(/\/board$/);
    const testerUrl = page.url().replace(/board$/, "testing");

    // The original project is the older one with the viewer.
    await page.goto("/");
    await page.getByRole("link", { name: /Studentski servis.*Članova: 2/ }).click();
    await expect(page).toHaveURL(/\/board$/);
    const testedUrl = page.url().replace(/board$/, "");
    await page.getByRole("link", { name: "Testiranje" }).click();
    await page.getByRole("button", { name: "Nova sesija" }).click();
    await page.getByRole("dialog").getByLabel("Naziv sesije").fill("Prvi krug");
    await page.getByRole("dialog").getByRole("button", { name: "Kreiraj" }).click();
    const link = await page.locator('input[readonly][value*="/qa/"]').inputValue();

    await page.goto(link);
    await expect(page.getByRole("combobox", { name: "Projekat koji testira" })).toBeVisible();
    await choose(page, page.getByRole("combobox", { name: "Projekat koji testira" }), "Mobilna aplikacija");
    await page.getByRole("button", { name: "Prihvati testiranje" }).click();
    await expect(page).toHaveURL(testerUrl);

    // An empty form shows our own message, not the browser's.
    await page.getByRole("button", { name: "Prijavi grešku" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Pošalji prijavu" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Popunite ovo polje." })).toBeVisible();
    await dialog.getByLabel("Naslov").fill("Aplikacija se gasi pri čuvanju");
    await dialog.getByLabel(/Koraci do greške/).fill("Otvoriti zadatak i kliknuti na Sačuvaj.");
    await dialog.getByRole("button", { name: "Visok" }).click();
    await dialog.getByRole("button", { name: "Pošalji prijavu" }).click();
    await expect(page.getByText("Aplikacija se gasi pri čuvanju")).toBeVisible();

    await page.goto(`${testedUrl}backlog`);
    await card(page, "Aplikacija se gasi").click();
    await choose(page, page.getByRole("dialog").getByRole("combobox", { name: "Status greške" }), "Potvrđena");
    await expect(page.getByText("Sačuvano")).toBeVisible();
    await shot(page, "13-greska");
    await page.getByRole("dialog").getByRole("button", { name: "Zatvori" }).click();
    await page.getByRole("link", { name: "Testiranje" }).click();
    await expect(page.getByText("Testira: Mobilna aplikacija")).toBeVisible();
    await shot(page, "14-testiranje");

    await page.goto(testerUrl);
    await expect(page.getByText("Potvrđena")).toBeVisible();
    await shot(page, "15-prijave");
  });

  await test.step("remaining screens, English, Cyrillic, dark theme and phone", async () => {
    await page.goto("/my-work");
    await expect(page.getByRole("link", { name: /Uvoz projekta/ }).first()).toBeVisible();
    await shot(page, "07-moji-zadaci");
    await page.goto("/about");
    await expect(page.getByRole("heading", { name: "Uloge i prava" })).toBeVisible();
    await shot(page, "08-o-softveru");
    await page.goto("/account");
    await page.getByRole("button", { name: "Tamna" }).click();
    const language = (label: string) => page.getByRole("combobox", { name: label });
    await language("Jezik").click();
    await page.getByRole("option", { name: /English/ }).click();
    await expect(page.getByRole("heading", { name: "Account" })).toBeVisible();
    await language("Language").click();
    await page.getByRole("option", { name: /Српски/ }).click();
    await expect(page.getByRole("heading", { name: "Налог" })).toBeVisible();
    await language("Језик").click();
    await page.getByRole("option", { name: /Srpski/ }).click();
    await expect(page.getByRole("heading", { name: "Nalog" })).toBeVisible();
    await page.goto("/");
    await page.getByRole("link", { name: /Studentski servis/ }).first().click();
    await expect(page).toHaveURL(/\/board$/);
    const first = await page.getByRole("navigation", { name: "Projekti" }).getByRole("link", { name: "Studentski servis" }).all();
    for (const link of first) {
      await link.click();
      if (await column(page, "U toku").getByRole("button", { name: /Uvoz projekta/ }).count()) break;
    }
    await shot(page, "09-tabla-tamna");
    await card(page, "Uvoz projekta").click();
    await shot(page, "10-zadatak-tamni");
    await page.getByRole("dialog").getByRole("button", { name: "Zatvori" }).click();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(card(page, "Uvoz projekta")).toBeVisible();
    await shot(page, "11-telefon-tabla");
  });

  await test.step("activity and sprint completion", async () => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("link", { name: "Aktivnost" }).click();
    await expect(page.getByText(/pokreće sprint/).first()).toBeVisible();
    await page.getByRole("link", { name: "Sprintovi" }).click();
    await page.getByRole("button", { name: "Završi sprint" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Završi sprint" }).click();
    await expect(page.getByText("Završen", { exact: true })).toBeVisible();
    await expect(page.getByText("Retrospektiva")).toBeVisible();
    await shot(page, "12-sprintovi");
  });

  await test.step("a forgotten password is replaced by email", async () => {
    const smtp = await startFakeSmtp(Number(process.env.SMTP_PORT ?? 2525));
    await other.getByRole("button", { name: "Odjava" }).click();
    await other.getByRole("link", { name: "Zaboravili ste lozinku?" }).click();
    await expect(other.getByRole("heading", { name: "Nova lozinka" })).toBeVisible();
    await other.getByLabel("Email adresa").fill(guest.email);
    await shot(other, "22-zaboravljena-lozinka");
    await other.getByRole("button", { name: "Pošaljite link" }).click();
    await expect(other.locator('p[role="status"]')).toContainText("poslali smo link");
    const link = /http:\/\/localhost:\d+\/reset\?token=[A-Za-z0-9_-]+/.exec(await nextMessage(smtp, 1))![0];
    await other.goto(link);
    await other.getByLabel(/^Nova lozinka/).fill("potpuno-nova-lozinka");
    await other.getByRole("button", { name: "Sačuvajte lozinku" }).click();
    await expect(other.locator('p[role="status"]')).toContainText("Lozinka je promenjena");
    await other.getByLabel("Email adresa").fill(guest.email);
    await other.getByLabel(/^Lozinka/).fill("potpuno-nova-lozinka");
    await other.getByRole("button", { name: "Prijavite se" }).click();
    await expect(other.getByRole("heading", { name: "Projekti", level: 1 })).toBeVisible();
    await smtp.close();
  });

  expect(errors).toEqual([]);
  await other.context().close();
});
