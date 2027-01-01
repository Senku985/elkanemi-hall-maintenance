import { expect, test } from "@playwright/test";

import { PASSWORD, registerUser, setApproval, superuser } from "../local-supabase";

const MAILBOX = "http://127.0.0.1:54324/api/v1";

test("a resident who forgot their password gets an email and chooses a new one", async ({
  page,
  request,
}) => {
  const resident = await registerUser("Forgetful");
  await setApproval(resident.id, "approved");
  const { data } = await superuser.from("profiles").select("email").eq("id", resident.id).single();
  const email = data!.email;

  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await expect(page.getByRole("heading", { name: "Forgot your password?" })).toBeVisible();

  // An unknown email gets the same answer, so the form doesn't reveal who has an account.
  for (const address of ["nobody@example.com", email]) {
    await page.getByLabel("Email").fill(address);
    await page.getByRole("button", { name: "Send link" }).click();
    await expect(page.getByText(`If ${address} has an account`)).toBeVisible();
  }

  let link = "";
  await expect(async () => {
    const found = await request.get(`${MAILBOX}/search`, { params: { query: `to:${email}` } });
    const [message] = (await found.json()).messages;
    expect(message.Subject).toBe("Choose a new password");
    const { HTML } = await (await request.get(`${MAILBOX}/message/${message.ID}`)).json();
    link = HTML.match(/href="([^"]+)"/)[1];
  }).toPass({ timeout: 10_000 });

  // Email scanners open links. That must not use up the link.
  await request.get(link);

  await page.goto(link);
  await page.getByLabel("New password").fill("a-brand-new-password");
  await page.getByRole("button", { name: "Save and log in" }).click();
  await expect(page.getByRole("heading", { name: "My requests" })).toBeVisible();

  const logIn = (password: string) =>
    resident.client.auth.signInWithPassword({ email, password }).then(({ error }) => error?.code);
  expect(await logIn(PASSWORD)).toBe("invalid_credentials");
  expect(await logIn("a-brand-new-password")).toBeUndefined();

  // The link works only once.
  await page.goto(link);
  await page.getByLabel("New password").fill("another-password");
  await page.getByRole("button", { name: "Save and log in" }).click();
  await expect(page.getByText("This link has expired or was already used.")).toBeVisible();
  expect(await logIn("another-password")).toBe("invalid_credentials");
});
