"use client";

import type { Connector } from "@wagmi/core";
import { base } from "wagmi/chains";
import { useConnect, useConnectors } from "wagmi";

export function ConnectSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const connectors = useConnectors() as unknown as readonly Connector[];
  const { connect, isPending, variables } = useConnect();
  const pendingConnector = variables?.connector as Connector | undefined;
  const pendingId = pendingConnector?.id;

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="connect-title"
      onClick={onClose}
    >
      <div
        className="neon-surface w-full max-w-md rounded-t-2xl border border-cyan-500/40 p-4 shadow-[0_0_40px_rgba(0,255,255,0.15)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 id="connect-title" className="font-display text-lg tracking-wide text-cyan-200">
            Connect wallet
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-zinc-400 hover:bg-white/5 hover:text-white"
          >
            Close
          </button>
        </div>
        <ul className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto">
          {connectors.map((conn) => (
            <li key={conn.uid}>
              <button
                type="button"
                disabled={isPending}
                onClick={() =>
                  connect(
                    { connector: conn, chainId: base.id },
                    { onSuccess: onClose },
                  )
                }
                className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-left text-sm text-zinc-100 transition hover:border-cyan-400/50 hover:bg-cyan-950/30 disabled:opacity-50"
              >
                <span>{conn.name}</span>
                {isPending && pendingId === conn.id ? (
                  <span className="text-xs text-cyan-400">Connecting…</span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
