import SplashScreen from "@/components/SplashScreen";
import HomeScreen from "@/components/HomeScreen";

export default function Home() {
  return (
    <div className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-hidden bg-[#1C1E2B] shadow-2xl">
      <HomeScreen />
      <SplashScreen />
    </div>
  );
}
