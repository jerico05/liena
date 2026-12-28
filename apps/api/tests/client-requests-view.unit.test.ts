import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { buildClientRequestsView, buildProviderRequestsView } from "@liena/mobile";

describe("mes demandes views", () => {
  test("client empty state shows dedicated message", () => {
    const serialized = JSON.stringify(buildClientRequestsView([]));
    assert.match(serialized, /Pas de demande pour le moment/);
    assert.match(serialized, /liena-client-requests-empty/);
  });

  test("client with requests shows list items", () => {
    const serialized = JSON.stringify(
      buildClientRequestsView([
        {
          id: 42,
          description: "Réparation fuite",
          zone: "Lomé",
          clientContact: "+22811111111",
          locationLat: "6.1",
          locationLon: "1.2",
          locationAccuracy: null,
          status: "SENT",
        },
      ]),
    );
    assert.match(serialized, /liena-client-requests/);
    assert.match(serialized, /Demande #42/);
    assert.match(serialized, /Envoyée/);
  });

  test("provider empty state shows dedicated message", () => {
    const serialized = JSON.stringify(buildProviderRequestsView([]));
    assert.match(serialized, /Pas de demande pour le moment/);
    assert.match(serialized, /liena-provider-requests-empty/);
  });

  test("provider with requests shows list items", () => {
    const serialized = JSON.stringify(
      buildProviderRequestsView([
        {
          id: 7,
          description: "Installation",
          zone: "Kara",
          clientContact: "client@example.com",
          locationLat: null,
          locationLon: null,
          locationAccuracy: null,
          status: "ACCEPTED",
        },
      ]),
    );
    assert.match(serialized, /Mes demandes/);
    assert.match(serialized, /Demande #7/);
    assert.match(serialized, /Acceptée/);
  });
});