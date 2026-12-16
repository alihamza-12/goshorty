import SplashScreen from '@/components/SplashScreen';
import LoadingPlaceholder from '@/components/LoadingPlaceholder';
/** Shows the original animation once on each full page load. */
export default function StartupGate(){return <div className="startup-gate"><SplashScreen/><div className="startup-fallback" aria-hidden="true"><LoadingPlaceholder/></div></div>}
