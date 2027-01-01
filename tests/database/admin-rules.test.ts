import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { makeAdmin, registerUser, setApproval, superuser } from "../local-supabase";

type User = Awaited<ReturnType<typeof registerUser>>;

let admin: User;
let ada: User;
let workerId: number;

const worker = { name: "Musa Test", trade: "Plumber", phone: "0800 000 0000" };

async function newRequest(photo_path: string | null = null) {
  const { data, error } = await ada.client
    .from("requests")
    .insert({
      category: "plumbing",
      title: "Leaking tap",
      description: "The tap drips all night long.",
      location: "Room T1",
      photo_path,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

const update = (
  user: User,
  id: number,
  status: "open" | "in_progress" | "fixed" | "cancelled",
  extra: { p_worker_id?: number; p_note?: string } = {},
) => user.client.rpc("admin_update_request", { p_request_id: id, p_status: status, ...extra });

beforeAll(async () => {
  [admin, ada] = await Promise.all([registerUser("Admin"), registerUser("Ada")]);
  await Promise.all([makeAdmin(admin.id), setApproval(ada.id, "approved")]);
  const { data, error } = await admin.client.from("workers").insert(worker).select("id").single();
  if (error) throw error;
  workerId = data.id;
});

// Start each test with no requests, so the limit on them doesn't get in the way.
beforeEach(async () => {
  await superuser.from("requests").delete().eq("resident_id", ada.id);
});

describe("residents can't use admin powers", () => {
  it("such as updating requests, even their own", async () => {
    expect((await update(ada, await newRequest(), "fixed")).error?.code).toBe("42501");
  });

  it("such as assigning a worker directly", async () => {
    const id = await newRequest();
    const { error } = await ada.client
      .from("requests")
      .update({ status: "cancelled", worker_id: workerId })
      .eq("id", id);
    expect(error?.code).toBe("42501");
  });

  it("such as seeing or changing workers and their phone numbers", async () => {
    expect((await ada.client.from("workers").select("phone")).data).toEqual([]);
    expect((await ada.client.from("workers").insert(worker)).error?.code).toBe("42501");
    const edit = ada.client.from("workers").update({ phone: "0900 000 0000" });
    expect((await edit.eq("id", workerId).select("id")).data).toEqual([]);
  });

  it("such as approving other people", async () => {
    const other = await registerUser("Other");
    const approve = ada.client.from("profiles").update({ approval: "approved" });
    expect((await approve.eq("id", other.id).select("id")).data).toEqual([]);
  });
});

describe("admins", () => {
  it("approve residents, but can't change roles", async () => {
    const newcomer = await registerUser("Newcomer");
    const approve = admin.client.from("profiles").update({ approval: "approved" });
    expect((await approve.eq("id", newcomer.id).select("id")).data).toHaveLength(1);
    const promote = admin.client.from("profiles").update({ role: "admin" });
    expect((await promote.eq("id", newcomer.id)).error?.code).toBe("42501");
  });

  it("see every request and photo", async () => {
    const path = `${ada.id}/${crypto.randomUUID()}.jpg`;
    const photos = (user: User) => user.client.storage.from("request-photos");
    await photos(ada).upload(path, new Uint8Array([0xff, 0xd8, 0xff]), {
      contentType: "image/jpeg",
    });
    const id = await newRequest(path);
    expect((await admin.client.from("requests").select("id").eq("id", id)).data).toHaveLength(1);
    expect((await photos(admin).createSignedUrl(path, 60)).error).toBeNull();
  });

  it("save status, worker and note together, and the resident sees the history", async () => {
    const id = await newRequest();
    const { error } = await update(admin, id, "in_progress", {
      p_worker_id: workerId,
      p_note: "  Musa comes at 4 pm.  ",
    });
    expect(error).toBeNull();

    const { data } = await ada.client
      .from("request_events")
      .select("kind, status, note, actor_id")
      .eq("request_id", id)
      .order("id");
    expect(data).toEqual([
      { kind: "status", status: "open", note: null, actor_id: ada.id },
      { kind: "status", status: "in_progress", note: null, actor_id: admin.id },
      { kind: "worker", status: "in_progress", note: null, actor_id: admin.id },
      { kind: "note", status: "in_progress", note: "Musa comes at 4 pm.", actor_id: admin.id },
    ]);
  });

  it("record nothing when nothing changed", async () => {
    const id = await newRequest();
    await update(admin, id, "open", { p_note: "   " });
    const { data } = await admin.client.from("request_events").select("id").eq("request_id", id);
    expect(data).toHaveLength(1);
  });

  it("can't change or create a cancelled request", async () => {
    const id = await newRequest();
    expect((await update(admin, id, "cancelled")).error?.code).toBe("22023");
    await ada.client.from("requests").update({ status: "cancelled" }).eq("id", id);
    expect((await update(admin, id, "in_progress")).error?.code).toBe("P0002");
  });

  it("can't assign an inactive worker, but keep one who is already assigned", async () => {
    const { data: temp } = await admin.client.from("workers").insert(worker).select("id").single();
    const assigned = await newRequest();
    await update(admin, assigned, "in_progress", { p_worker_id: temp!.id });
    await admin.client.from("workers").update({ active: false }).eq("id", temp!.id);

    const other = await update(admin, await newRequest(), "open", { p_worker_id: temp!.id });
    expect(other.error?.code).toBe("22023");
    expect((await update(admin, assigned, "fixed", { p_worker_id: temp!.id })).error).toBeNull();
    const { data } = await superuser.from("requests").select("status").eq("id", assigned).single();
    expect(data?.status).toBe("fixed");
  });

  it("can't delete workers or rewrite history", async () => {
    expect((await admin.client.from("workers").delete().eq("id", workerId)).error?.code).toBe(
      "42501",
    );
    const rewrite = admin.client.from("request_events").update({ note: "Changed" });
    expect((await rewrite.gt("id", 0)).error?.code).toBe("42501");
  });
});
