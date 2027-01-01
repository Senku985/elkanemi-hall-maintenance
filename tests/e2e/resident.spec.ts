import { expect, test } from "@playwright/test";

import { PASSWORD, registerUser, setApproval, superuser, uniqueEmail } from "../local-supabase";

test("a resident registers, is approved, reports a problem and cancels it", async ({ page }) => {
  const email = uniqueEmail("e2e");

  await page.goto("/requests");
  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/register");
  await page.getByLabel("Full name").fill("Tolu Example");
  await page.getByLabel("Room number").fill("b12");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Register" }).click();
  await expect(page.getByRole("heading", { name: "Waiting for approval" })).toBeVisible();

  // Still locked out of the resident pages.
  await page.goto("/requests/new");
  await expect(page).toHaveURL(/\/waiting$/);

  const { data: profile } = await superuser
    .from("profiles")
    .select("id")
    .eq("email", email)
    .single();
  await setApproval(profile!.id, "approved");
  await page.getByRole("link", { name: "Check again" }).click();
  await expect(page.getByRole("heading", { name: "My requests" })).toBeVisible();

  await page.getByRole("link", { name: "Report a problem" }).click();
  await expect(page.getByLabel("Where is it?")).toHaveValue("Room B12");
  await page.getByLabel("Category").selectOption("plumbing");
  await page.getByLabel("What's wrong?").fill("Tap won't stop running");
  await page.getByLabel("Details").fill("It started this morning and the sink is filling up.");

  // A real 3000 x 2000 image, drawn in the browser, to prove it gets shrunk.
  const dataUrl = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 3000;
    canvas.height = 2000;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#4a7ea8";
    context.fillRect(0, 0, 3000, 2000);
    context.fillStyle = "#ddd";
    context.fillRect(1000, 500, 1000, 1000);
    return canvas.toDataURL("image/png");
  });
  await page.getByLabel("Photo (optional)").setInputFiles({
    name: "tap.png",
    mimeType: "image/png",
    buffer: Buffer.from(dataUrl.split(",")[1], "base64"),
  });
  await expect(page.getByAltText("The photo you chose")).toBeVisible();
  await page.getByRole("button", { name: "Send request" }).click();

  await expect(page.getByRole("heading", { name: "Tap won't stop running" })).toBeVisible();
  // The photo isn't downloaded until it's asked for.
  const photo = page.getByAltText(/Photo of the problem/);
  await expect(photo).toHaveCount(0);
  await page.getByRole("button", { name: "View photo" }).click();
  await expect
    .poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBe(1600);

  await page.getByRole("button", { name: "Hide photo" }).click();
  await expect(photo).toBeHidden();

  await page.getByRole("button", { name: "Cancel this request" }).click();
  await page.getByRole("button", { name: "Yes, cancel it" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Cancelled by you" })).toBeVisible();

  // A cancelled request moves to the finished list.
  await page.getByRole("link", { name: "Back to my requests" }).click();
  await expect(page.getByText("You have no active requests.")).toBeVisible();
  await page.getByRole("link", { name: "Finished" }).click();
  await expect(page.getByRole("link", { name: /Tap won't stop running/ })).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("That email and password don't match.")).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue(email);
});

test("the request form explains problems and keeps what was typed", async ({ page }) => {
  const email = uniqueEmail("e2e-errors");
  const { data } = await superuser.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: "Sam Example", room_number: "C3" },
  });
  await setApproval(data.user!.id, "approved");

  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.getByRole("link", { name: "Report a problem" }).click();

  await page.getByLabel("Category").selectOption("electrical");
  await page.getByLabel("What's wrong?").fill("Socket sparks");
  // Spaces pass the browser's own length check but not the server's.
  await page.getByLabel("Details").fill("too short      ");
  await page.getByRole("button", { name: "Send request" }).click();

  await expect(page.getByText("Use at least 10 characters")).toBeVisible();
  await expect(page.getByLabel("Category")).toHaveValue("electrical");
  await expect(page.getByLabel("What's wrong?")).toHaveValue("Socket sparks");

  await page.goto("/requests/999999999");
  await expect(page.getByRole("heading", { name: "We can't find that page" })).toBeVisible();
});

test("a resident at the limit sees why, and long histories are shortened", async ({ page }) => {
  const resident = await registerUser("Limit");
  await setApproval(resident.id, "approved");
  const ids: number[] = [];
  for (const title of ["First problem", "Second problem", "Third problem"]) {
    const { data, error } = await resident.client
      .from("requests")
      .insert({
        title,
        category: "other",
        description: "Something in the room needs fixing.",
        location: "Room T1",
      })
      .select("id")
      .single();
    expect(error).toBeNull();
    ids.push(data!.id);
  }
  // Four more entries, as if an admin kept reopening it.
  for (const status of ["in_progress", "fixed", "in_progress", "open"] as const) {
    await superuser.from("requests").update({ status }).eq("id", ids[0]);
  }

  const { data: profile } = await superuser
    .from("profiles")
    .select("email")
    .eq("id", resident.id)
    .single();
  await page.goto("/login");
  await page.getByLabel("Email").fill(profile!.email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.getByRole("link", { name: "Report a problem" }).click();
  await expect(page.getByText("You have 3 unfinished requests")).toBeVisible();
  await expect(page.getByRole("button", { name: "Send request" })).toHaveCount(0);

  await page.goto(`/requests/${ids[0]}`);
  const entries = page.getByRole("listitem").filter({ hasText: /by (you|an admin)/ });
  await expect(entries).toHaveCount(3);
  await page.getByText("Show all 5").click();
  await expect(entries).toHaveCount(5);
  await expect(page.getByText("Show fewer")).toBeVisible();
});
