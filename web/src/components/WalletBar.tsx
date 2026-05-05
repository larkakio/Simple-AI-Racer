"use client";

import { base } from "wagmi/chains";
import { useCallback, useState } from "react";
import { useDisconnect, useSwitchChain } from "wagmi";
import { useConnection } from "wagmi";
import { ConnectSheet } from "./ConnectSheet";

function shortAddr(a: string) {
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

export function WalletBar() {
  const { address, chainId, isConnected, status } = useConnection();
  const { disconnect } = useDisconnect();
  const { switchChain, isPending: isSwitching } = useSwitchChain();
  const [sheetOpen, setSheetOpen] = useState(false);

  const wrongNetwork =
    isConnected && chainId !== undefined && chainId !== base.id;

  const onSwitch = useCallback(() => {
    switchChain({ chainId: base.id });
  }, [switchChain]);

  return (
    <>
      <header className="relative z-50 flex flex-wrap items-center justify-between gap-2 border-b border-cyan-500/20 bg-black/60 px-3 py-2 backdrop-blur-md">
        <span className="font-display text-xs uppercase tracking-[0.2em] text-cyan-300/90">
          Simple AI Racer
        </span>
        <div className="flex items-center gap-2">
          {isConnected && address ? (
            <>
              <span className="hidden font-mono text-xs text-zinc-300 sm:inline">
                {shortAddr(address)}
              </span>
              <button
                type="button"
                onClick={() => disconnect()}
                className="rounded-lg border border-white/10 px-2 py-1 text-xs text-zinc-400 hover:border-rose-500/40 hover:text-rose-200"
              >
                Disconnect
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              disabled={status === "connecting"}
              className="rounded-lg bg-gradient-to-r from-cyan-600 to-fuchsia-600 px-3 py-1.5 text-xs font-semibold text-white shadow-[0_0_20px_rgba(0,255,255,0.35)] disabled:opacity-50"
            >
              Connect wallet
            </button>
          )}
        </div>
      </header>

      {wrongNetwork ? (
        <div className="relative z-50 flex items-center justify-between gap-2 border-b border-amber-500/40 bg-amber-950/50 px-3 py-2 text-xs text-amber-100">
          <span>Wrong network — switch to Base to check in.</span>
          <button
            type="button"
            onClick={onSwitch}
            disabled={isSwitching}
            className="shrink-0 rounded-md bg-amber-500 px-2 py-1 font-medium text-black hover:bg-amber-400 disabled:opacity-50"
          >
            {isSwitching ? "Switching…" : "Switch to Base"}
          </button>
        </div>
      ) : null}

      <ConnectSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </>
  );
}
