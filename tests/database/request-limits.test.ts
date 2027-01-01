import { beforeEach, describe, expect, it } from "vitest";

import { registerUser, setApproval, superuser } from "../local-supabase";

let resident: Awaited<ReturnType<typeof registerUser>>;

const send = () =>
  resident.client
    .from("requests")
    .insert({
      category: "other",
      title: "Broken thing",
      description: "Something in the room needs fixing.",
      location: "Room T1",
    })
    .select("id")
    .single();
const cancel = (id: number) =>
  resident.client.from("requests").update({ status: "cancelled" }).eq("id", id);

beforeEach(async () => {
  resident = await registerUser("Limit");
  await setApproval(resident.id, "approved");
});

describe("request limits", () => {
  it("allow 3 unfinished requests, and another once one is finished", async () => {
    const first = await send();
    await send();
    expect((await send()).error).toBeNull();
    expect((await send()).error?.code).toBe("RL001");

    await superuser.from("requests").update({ status: "fixed" }).eq("id", first.data!.id);
    expect((await send()).error).toBeNull();
  });

  it("allow 5 in 24 hours, counting cancelled ones", async () => {
    for (let i = 0; i < 5; i++) await cancel((await send()).data!.id);
    expect((await send()).error?.code).toBe("RL002");

    const yesterday = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString();
    await superuser
      .from("requests")
      .update({ created_at: yesterday })
      .eq("resident_id", resident.id);
    expect((await send()).error).toBeNull();
  });

  it("hold when several are sent at the same moment", async () => {
    const results = await Promise.all(Array.from({ length: 8 }, send));
    expect(results.filter((result) => !result.error)).toHaveLength(3);
  });
});
