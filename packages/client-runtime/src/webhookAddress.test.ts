import { describe, expect, it } from "vite-plus/test";

import { webhookAddress } from "./webhookAddress.ts";

const endpoint = {
  path: "/hooks/abc",
  hasSecret: true,
};

describe("webhookAddress", () => {
  it("is the bare path, not copyable, when no base URL exists", () => {
    expect(webhookAddress(endpoint, null)).toEqual({ address: "/hooks/abc", copyable: false });
  });

  it("joins the path to the environment's own address", () => {
    expect(webhookAddress(endpoint, "https://home.example.net")).toEqual({
      address: "https://home.example.net/hooks/abc",
      copyable: true,
    });
  });
});
