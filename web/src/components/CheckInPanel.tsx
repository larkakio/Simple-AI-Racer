"use client";

import { base } from "wagmi/chains";
import { useCallback, useMemo, useState } from "react";
import { zeroAddress } from "viem";
import {
  useConnection,
  useReadContract,
  useSwitchChain,
  useWriteContract,
} from "wagmi";
import { getBuilderDataSuffix } from "@/lib/builderCode";
import {
  getCheckInContractAddress,
  simpleCheckInAbi,
} from "@/lib/contracts/simpleCheckIn";

export function CheckInPanel() {
  const { address, chainId, isConnected } = useConnection();
  const contractAddress = useMemo(() => getCheckInContractAddress(), []);
  const { switchChainAsync, isPending: isSwitching } = useSwitchChain();
  const { writeContractAsync, isPending: isWriting } = useWriteContract();
  const [error, setError] = useState<string | null>(null);

  const readEnabled = Boolean(contractAddress && address && isConnected);

  const { data: streak, refetch } = useReadContract({
    address: contractAddress,
    abi: simpleCheckInAbi,
    functionName: "streak",
    args: [address ?? zeroAddress],
    chainId: base.id,
    query: { enabled: readEnabled },
  });

  const busy = isWriting || isSwitching;

  const onCheckIn = useCallback(async () => {
    setError(null);
    if (!isConnected || !address) {
      setError("Connect your wallet first.");
      return;
    }
    if (!contractAddress) {
      setError("Check-in contract is not configured.");
      return;
    }
    const baseId = base.id;
    try {
      if (chainId !== baseId) {
        await switchChainAsync({ chainId: baseId });
      }
      const dataSuffix = getBuilderDataSuffix();
      await writeContractAsync({
        address: contractAddress,
        abi: simpleCheckInAbi,
        functionName: "checkIn",
        args: [],
        chainId: baseId,
        ...(dataSuffix ? { dataSuffix } : {}),
      });
      await refetch();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Transaction failed.";
      setError(msg);
    }
  }, [
    address,
    chainId,
    contractAddress,
    isConnected,
    refetch,
    switchChainAsync,
    writeContractAsync,
  ]);

  if (!contractAddress) {
    return (
      <div className="mx-3 mb-2 rounded-xl border border-zinc-700/80 bg-zinc-950/80 px-3 py-2 text-xs text-zinc-500">
        Daily check-in is unavailable until{" "}
        <code className="text-zinc-400">NEXT_PUBLIC_CHECK_IN_CONTRACT_ADDRESS</code>{" "}
        is set.
      </div>
    );
  }

  return (
    <div className="neon-surface mx-3 mb-2 rounded-xl border border-fuchsia-500/30 px-3 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-display text-xs uppercase tracking-widest text-fuchsia-200/90">
            Daily on-chain check-in
          </p>
          {isConnected && streak !== undefined ? (
            <p className="mt-1 font-mono text-sm text-zinc-300">
              Streak: <span className="text-lime-300">{String(streak)}</span>
            </p>
          ) : (
            <p className="mt-1 text-xs text-zinc-500">Connect to view streak.</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => void onCheckIn()}
          disabled={!isConnected || busy}
          className="shrink-0 rounded-lg bg-gradient-to-br from-fuchsia-600 to-cyan-600 px-4 py-2 text-xs font-semibold text-white shadow-[0_0_24px_rgba(217,70,239,0.35)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? "Please wait…" : "Check in on Base"}
        </button>
      </div>
      {error ? (
        <p className="mt-2 text-xs text-rose-400" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
