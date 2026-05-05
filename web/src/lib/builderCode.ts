import type { Hex } from "viem";
import { Attribution } from "ox/erc8021";

/**
 * ERC-8021 calldata suffix for Base Builder Codes (`bc_…`).
 * Prefer env override when tooling requires a fixed hex suffix.
 */
export function getBuilderDataSuffix(): Hex | undefined {
  const hexOverride = process.env.NEXT_PUBLIC_BUILDER_CODE_SUFFIX;
  if (hexOverride?.startsWith("0x") && hexOverride.length > 2) {
    return hexOverride as Hex;
  }
  const code = process.env.NEXT_PUBLIC_BUILDER_CODE;
  if (!code?.startsWith("bc_")) return undefined;
  return Attribution.toDataSuffix({ codes: [code] });
}
