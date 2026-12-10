import React from 'react';

const Loader = () => {
	return (
		<div className="w-40 mx-auto flex items-center justify-center">
			<svg
				viewBox="0 0 180 28"
				fill="none"
				xmlns="http://w3.org"
				className="w-full h-7 overflow-visible"
			>
				<defs>
					{/* Blue to Cyan Gradient */}
					<linearGradient
						id="lumina-wave-grad"
						x1="0%"
						y1="0%"
						x2="100%"
						y2="0%"
					>
						<stop
							offset="0%"
							stopColor="#2563eb"
							stopOpacity="0.2"
						/>
						<stop
							offset="50%"
							stopColor="#22d3ee"
							stopOpacity="1"
						/>
						<stop
							offset="100%"
							stopColor="#3b82f6"
							stopOpacity="0.2"
						/>
					</linearGradient>

					{/* Neon Glow Filter */}
					<filter
						id="wave-glow"
						x="-20%"
						y="-40%"
						width="140%"
						height="180%"
					>
						<feGaussianBlur
							stdDeviation="2.5"
							result="blur"
						/>
						<feMerge>
							<feMergeNode in="blur" />
							<feMergeNode in="SourceGraphic" />
						</feMerge>
					</filter>
				</defs>

				{/* Subtle Track (Alternating Half-Circle Waves) */}
				<path
					d="M 10 14 A 10 10 0 0 1 30 14 A 10 10 0 0 0 50 14 A 10 10 0 0 1 70 14 A 10 10 0 0 0 90 14 A 10 10 0 0 1 110 14 A 10 10 0 0 0 130 14 A 10 10 0 0 1 150 14 A 10 10 0 0 0 170 14"
					stroke="currentColor"
					strokeOpacity="0.15"
					strokeWidth="3.5"
					strokeLinecap="round"
				/>

				{/* Continuously Flowing Glowing Pulse */}
				<path
					d="M 10 14 A 10 10 0 0 1 30 14 A 10 10 0 0 0 50 14 A 10 10 0 0 1 70 14 A 10 10 0 0 0 90 14 A 10 10 0 0 1 110 14 A 10 10 0 0 0 130 14 A 10 10 0 0 1 150 14 A 10 10 0 0 0 170 14"
					stroke="url(#lumina-wave-grad)"
					strokeWidth="3.5"
					strokeLinecap="round"
					filter="url(#wave-glow)"
					strokeDasharray="95 260"
					className="animate-[waveFlow_1.6s_linear_infinite]"
				/>
			</svg>
		</div>
	);
};

export default Loader;
