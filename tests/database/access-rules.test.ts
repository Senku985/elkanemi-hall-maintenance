import { beforeAll, describe, expect, it } from "vitest";

import { registerUser, setApproval, superuser, visitor } from "../local-supabase";

type User = Awaited<ReturnType<typeof registerUser>>;

const newRequest = {
  category: "plumbing" as const,
  title: "Leaking tap",
  description: "The tap drips all night long.",
  location: "Room T1",
};
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const upload = (user: User, path: string, contentType = "image/jpeg") =>
  user.client.storage.from("request-photos").upload(path, jpeg, { contentType });

let ada: User;
let bola: User;
let pending: User;
let adasRequest: number;
let adasPhoto: string;

beforeAll(async () => {
  [ada, bola, pending] = await Promise.all([
    registerUser("Ada"),
    registerUser("Bola"),
    registerUser("Pending"),
  ]);
  await Promise.all([setApproval(ada.id, "approved"), setApproval(bola.id, "approved")]);

  adasPhoto = `${ada.id}/${crypto.randomUUID()}.jpg`;
  expect((await upload(ada, adasPhoto)).error).toBeNull();
  const { data, error } = await ada.client
    .from("requests")
    .insert({ ...newRequest, photo_path: adasPhoto })
    .select("id")
    .single();
  if (error) throw error;
  adasRequest = data.id;
});

describe("accounts", () => {
  it("ignores a role or approval sent while registering", async () => {
    const sneaky = await registerUser("Sneaky", { role: "admin", approval: "approved" });
    const { data } = await sneaky.client.from("profiles").select("role, approval").single();
    expect(data).toEqual({ role: "resident", approval: "pending" });
  });

  it("refuses to change your own role or approval", async () => {
    const approve = pending.client.from("profiles").update({ approval: "approved" });
    // Only admins may change approvals, so this finds no rows to change.
    expect((await approve.eq("id", pending.id).select("id")).data).toEqual([]);
    const { data } = await pending.client.from("profiles").select("approval").single();
    expect(data?.approval).toBe("pending");
    const promote = ada.client.from("profiles").update({ role: "admin" });
    expect((await promote.eq("id", ada.id)).error?.code).toBe("42501");
  });

  it("shows only your own profile", async () => {
    const { data } = await ada.client.from("profiles").select("id");
    expect(data).toEqual([{ id: ada.id }]);
  });
});

describe("requests", () => {
  it("are hidden from visitors", async () => {
    expect((await visitor().from("requests").select("id")).error?.code).toBe("42501");
  });

  it("can't be created before approval", async () => {
    const { error } = await pending.client.from("requests").insert(newRequest);
    expect(error?.code).toBe("42501");
  });

  it("can't be created with a chosen owner or status", async () => {
    const asBola = await ada.client
      .from("requests")
      .insert({ ...newRequest, resident_id: bola.id });
    expect(asBola.error?.code).toBe("42501");
    const fixed = await ada.client.from("requests").insert({ ...newRequest, status: "fixed" });
    expect(fixed.error?.code).toBe("42501");
  });

  it("are hidden from other residents, with their history", async () => {
    expect((await bola.client.from("requests").select("id").eq("id", adasRequest)).data).toEqual(
      [],
    );
    const history = bola.client.from("request_events").select("id").eq("request_id", adasRequest);
    expect((await history).data).toEqual([]);
  });

  it("can't be cancelled by another resident", async () => {
    await bola.client.from("requests").update({ status: "cancelled" }).eq("id", adasRequest);
    const { data } = await superuser
      .from("requests")
      .select("status")
      .eq("id", adasRequest)
      .single();
    expect(data?.status).toBe("open");
  });

  it("can only be cancelled by the owner, not marked fixed or edited", async () => {
    const fix = await ada.client.from("requests").update({ status: "fixed" }).eq("id", adasRequest);
    expect(fix.error?.code).toBe("42501");
    const edit = await ada.client
      .from("requests")
      .update({ title: "Edited" })
      .eq("id", adasRequest);
    expect(edit.error?.code).toBe("42501");
  });

  it("can't be cancelled once work has started", async () => {
    const { data: created } = await ada.client
      .from("requests")
      .insert(newRequest)
      .select("id")
      .single();
    await superuser.from("requests").update({ status: "in_progress" }).eq("id", created!.id);
    const { data } = await ada.client
      .from("requests")
      .update({ status: "cancelled" })
      .eq("id", created!.id)
      .select("id");
    expect(data).toEqual([]);
  });

  it("record who changed the status", async () => {
    const { data: created } = await ada.client
      .from("requests")
      .insert(newRequest)
      .select("id")
      .single();
    await ada.client.from("requests").update({ status: "cancelled" }).eq("id", created!.id);
    const { data } = await ada.client
      .from("request_events")
      .select("status, actor_id")
      .eq("request_id", created!.id)
      .order("id");
    expect(data).toEqual([
      { status: "open", actor_id: ada.id },
      { status: "cancelled", actor_id: ada.id },
    ]);
  });
});

describe("photos", () => {
  const link = (user: User) =>
    user.client.storage.from("request-photos").createSignedUrl(adasPhoto, 60);

  it("open for the owner only", async () => {
    expect((await link(ada)).error).toBeNull();
    expect((await link(bola)).error).not.toBeNull();
  });

  it("can't be uploaded to someone else's folder or before approval", async () => {
    expect((await upload(bola, `${ada.id}/x.jpg`)).error).not.toBeNull();
    expect((await upload(pending, `${pending.id}/x.jpg`)).error).not.toBeNull();
  });

  it("must be images", async () => {
    expect((await upload(ada, `${ada.id}/x.html`, "text/html")).error).not.toBeNull();
  });

  it("can't be claimed by another resident's request", async () => {
    const { error } = await bola.client
      .from("requests")
      .insert({ ...newRequest, photo_path: `${ada.id}/other.jpg` });
    expect(error?.code).toBe("42501");
  });

  it("can't be deleted while a request uses them", async () => {
    await ada.client.storage.from("request-photos").remove([adasPhoto]);
    expect((await link(ada)).error).toBeNull();
  });
});
