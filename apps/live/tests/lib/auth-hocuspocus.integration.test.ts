/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { EventEmitter } from "node:events";
import type { IncomingMessage } from "node:http";
import { setTimeout as wait } from "node:timers/promises";
import { Hocuspocus } from "@hocuspocus/server";
import type { WebSocket } from "ws";
import { afterEach, describe, expect, it, vi } from "vitest";

const { currentUser, getPageAccess } = vi.hoisted(() => ({ currentUser: vi.fn(), getPageAccess: vi.fn() }));
vi.mock("@/services/user.service", () => ({
  UserService: class {
    currentUser = currentUser;
    getPageAccess = getPageAccess;
  },
}));

import { onAuthenticate } from "@/lib/auth";

const PAGE_ID = "11111111-1111-4111-8111-111111111111";

// Hocuspocus wire format: variable-length integers and length-prefixed strings
const varUint = (value: number): number[] => (value < 128 ? [value] : [(value % 128) + 128, ...varUint(value >> 7)]);
const varString = (text: string) => [...varUint(Buffer.byteLength(text)), ...Buffer.from(text)];
const AUTH_MESSAGE = 2;

/**
 * Opens a connection on a real Hocuspocus server. The unit tests call `onAuthenticate` by hand, so only this one shows
 * that the installed Hocuspocus hands the hook what it reads and honours what it writes.
 */
const connect = async () => {
  const loaded = vi.fn();
  const server = new Hocuspocus({
    quiet: true,
    // like the live server's logger: with any `onConnect`, Hocuspocus 2 swaps the context for a copy while
    // `onAuthenticate` is still waiting for the API
    extensions: [{ async onConnect() {} }],
    onAuthenticate,
    async onLoadDocument({ context }) {
      loaded({ ...context });
    },
  });
  const socket = Object.assign(new EventEmitter(), { readyState: 1, send: vi.fn(), close: vi.fn(), ping: vi.fn() });
  const query = new URLSearchParams({ workspaceSlug: "ws", projectId: "socket-project", documentType: "project_page" });
  server.handleConnection(
    socket as unknown as WebSocket,
    { url: `/collaboration?${query}`, headers: {} } as IncomingMessage
  );
  const token = JSON.stringify({ id: "user-1", cookie: "session=abc" });
  socket.emit("message", Uint8Array.from([...varString(PAGE_ID), AUTH_MESSAGE, 0, ...varString(token)]));
  const connection = await vi.waitFor(() => {
    const [found] = server.documents.get(PAGE_ID)?.getConnections() ?? [];
    expect(found).toBeDefined();
    return found;
  });
  return { loaded, connection, socket };
};

describe("onAuthenticate on the installed Hocuspocus", () => {
  afterEach(() => vi.clearAllMocks());

  it.each([true, false])("opens the socket with read_only %s and the checked page's project", async (read_only) => {
    // the API answers over the network, after the server has gone on with its `onConnect` hooks
    currentUser.mockImplementation(() => wait(5, { id: "user-1", display_name: "U" }));
    getPageAccess.mockImplementation(() => wait(5, { project_id: "checked-project", read_only }));

    const { loaded, connection, socket } = await connect();

    expect(connection.readOnly).toBe(read_only);
    expect(loaded).toHaveBeenCalledWith(
      expect.objectContaining({ projectId: "checked-project", workspaceSlug: "ws", cookie: "session=abc" })
    );
    socket.emit("close", 1000, Buffer.from(""));
  });
});
