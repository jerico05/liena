import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { buildProviderDetailView, SCREENS } from "@liena/mobile";

describe("provider detail view", () => {
  test("service request link uses url then label (Yeria addLink)", () => {
    const view = buildProviderDetailView({
      id: "1",
      displayName: "Prestataire Test",
      categoryLabel: "Plomberie",
      zone: "Lomé",
      services: "Fuites",
      description: "Description",
      contact: "+22800000000",
      indicativePrice: null,
      categoryId: 1,
      createdAt: new Date().toISOString(),
      approvedAt: null,
    });
    const serialized = JSON.stringify(view);
    assert.match(serialized, /Envoyer une demande/);
    assert.match(serialized, new RegExp(SCREENS.serviceRequest("1").replace(/\//g, "\\/")));
    assert.ok(serialized.includes("/screens/providers/1/request"));
  });
});