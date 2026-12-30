import { expect, test } from "@playwright/test";

import { makeAdmin, PASSWORD, registerUser, superuser, uniqueEmail } from "../local-supabase";

test("an admin approves a resident, adds a worker and handles a request", async ({ page }) => {
  // A room of its own, so other test data can't get in the way.
  const room = `Z${Date.now().toString().slice(-7)}`;
  const email = uniqueEmail("e2e-admin");
  const { data } = await superuser.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: "Grace Admin", room_number: "OFFICE" },
  });
  await makeAdmin(data.user!.id);
  const resident = await registerUser("Tolu", { full_name: "Tolu Example", room_number: room });

  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Requests", exact: true })).toBeVisible();

  // Residents
  await page.getByRole("link", { name: /^Residents/ }).click();
  await expect(page.getByRole("heading", { name: "Residents" })).toBeVisible();
  await page.getByLabel("Room").fill(room.toLowerCase());
  await page.getByRole("button", { name: "Filter" }).click();
  await expect(page).toHaveURL(new RegExp(`room=${room}`, "i"));
  await expect(page.getByRole("listitem").filter({ hasText: "registered" })).toHaveCount(1);
  await page.getByRole("button", { name: "Approve Tolu Example" }).click();
  await expect(page.getByText("No residents match.")).toBeVisible();

  // Workers
  const workerName = `Musa ${room}`;
  await page.getByRole("link", { name: "Workers" }).click();
  await expect(page.getByRole("heading", { name: "Workers" })).toBeVisible();
  await page.getByLabel("Name").fill(workerName);
  await page.getByLabel("Trade").fill("Plumber");
  await page.getByLabel("Phone").fill("call me");
  await page.getByRole("button", { name: "Add worker" }).click();
  await expect(page.getByText("Enter a phone number using digits only")).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue(workerName);
  await page.getByLabel("Phone").fill("0800 000 0000");
  await page.getByRole("button", { name: "Add worker" }).click();
  await expect(page.getByText(`${workerName} added.`)).toBeVisible();

  // The approved resident reports a problem.
  const { data: request, error } = await resident.client
    .from("requests")
    .insert({
      category: "plumbing",
      title: "Tap won't stop running",
      description: "It started this morning.",
      location: `Room ${room}`,
    })
    .select("id")
    .single();
  expect(error).toBeNull();

  // Dashboard filters
  await page.getByRole("link", { name: "Requests", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Requests", exact: true })).toBeVisible();
  await page.getByLabel("Room").fill(room);
  await page.getByLabel("Category").selectOption("electrical");
  await page.getByRole("button", { name: "Filter" }).click();
  await expect(page.getByText("No requests match these filters.")).toBeVisible();
  await page.getByLabel("Category").selectOption("plumbing");
  await page.getByRole("button", { name: "Filter" }).click();
  await page.getByRole("link", { name: /Tap won't stop running/ }).click();
  await expect(page.getByRole("heading", { name: "Update this request" })).toBeVisible();

  // Request controls
  await page.getByLabel("Status").selectOption("in_progress");
  await page.getByLabel("Worker").selectOption({ label: `${workerName}, Plumber` });
  await page.getByLabel("Note (optional)").fill("Musa will come at 4 pm.");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await expect(page.getByLabel("Status")).toHaveValue("in_progress");
  await expect(page.getByLabel("Note (optional)")).toHaveValue("");
  await expect(page.getByText(`${workerName} assigned by Grace Admin`)).toBeVisible();

  // The resident sees the note, but not the worker's name or the admin's.
  await page.getByRole("button", { name: "Log out" }).click();
  const { data: profile } = await superuser
    .from("profiles")
    .select("email")
    .eq("id", resident.id)
    .single();
  await page.getByLabel("Email").fill(profile!.email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "My requests" })).toBeVisible();
  await page.goto(`/requests/${request!.id}`);
  await expect(page.getByText("Musa will come at 4 pm.")).toBeVisible();
  await expect(page.getByText("Worker assigned by an admin")).toBeVisible();
  await expect(page.getByText("Grace Admin")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Cancel this request" })).toHaveCount(0);

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/requests$/);
});
