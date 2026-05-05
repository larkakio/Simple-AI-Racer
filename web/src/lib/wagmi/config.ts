import { http, createConfig, createStorage, cookieStorage } from "wagmi";
import { base, mainnet } from "wagmi/chains";
import { baseAccount, injected, walletConnect } from "wagmi/connectors";

const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;

export const config = createConfig({
  chains: [base, mainnet],
  connectors: [
    injected(),
    baseAccount({
      appName: "Simple AI Racer",
    }),
    ...(projectId
      ? [
          walletConnect({
            projectId: projectId,
            showQrModal: true,
            metadata: {
              name: "Simple AI Racer",
              description: "Neon lane racer on Base",
              url:
                process.env.NEXT_PUBLIC_SITE_URL ?? "https://localhost:3000",
              icons: ["/app-icon.jpg"],
            },
          }),
        ]
      : []),
  ],
  storage: createStorage({ storage: cookieStorage }),
  ssr: true,
  transports: {
    [base.id]: http(),
    [mainnet.id]: http(),
  },
});

declare module "wagmi" {
  interface Register {
    config: typeof config;
  }
}
