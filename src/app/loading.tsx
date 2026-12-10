import Lumina from '@/components/icon';
import Loader from '@/components/loader';

export default function Loading() {
	return (
		<div className="min-h-screen w-full flex flex-col items-center justify-center bg-background text-foreground px-4 relative overflow-hidden select-none">
			{/* Background Ambient Glow */}
			<div className="absolute w-72 h-72 bg-blue-600/10 rounded-full blur-3xl pointer-events-none animate-pulse" />

			<div className="relative flex flex-col items-center max-w-xs w-full space-y-6">
				{/* Pulsing Brand Icon */}
				<div className="animate-bounce duration-1000">
					<Lumina size="lg" />
				</div>

				{/* Loading Text */}
				<div className="text-center space-y-1">
					<p className="text-xs font-medium tracking-wide text-foreground/80 animate-pulse">
						Loading Lumina AI workspace...
					</p>
				</div>

				{/* Loader */}
				<Loader />
			</div>
		</div>
	);
}
