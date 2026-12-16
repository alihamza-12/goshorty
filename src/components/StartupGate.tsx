import SplashScreen from '@/components/SplashScreen';
/** Keeps the branded startup visible while an asynchronous check finishes. */
export default function StartupGate(){return <div className="startup-gate"><SplashScreen/><span className="startup-spinner" aria-hidden="true"/></div>}
