import { CheckInPanel } from "@/components/CheckInPanel";
import { RacerGame } from "@/components/game/RacerGame";
import { WalletBar } from "@/components/WalletBar";

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col bg-[radial-gradient(ellipse_at_top,_rgba(0,245,255,0.12),_transparent_50%)]">
      <WalletBar />
      <CheckInPanel />
      <main className="relative flex flex-1 flex-col overflow-hidden neon-pulse-slow">
        <RacerGame />
      </main>
    </div>
  );
}
