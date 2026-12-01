'use client';

import React from 'react';
import { BackgroundGradient } from '@/components/ui/background-gradient';

export default function BackgroundGradientDemo() {
	return (
		<div>
			<BackgroundGradient className="max-w-sm rounded-[22px] bg-white p-4 sm:p-10 dark:bg-zinc-900">
				<img
					src="/jordans.webp"
					alt="jordans"
					height="400"
					width="400"
					className="object-contain"
				/>
				<p className="mt-4 mb-2 text-base text-black sm:text-xl dark:text-neutral-200">
					Air Jordan 4 Retro Reimagined
				</p>

				<p className="text-sm text-neutral-600 dark:text-neutral-400">
					The Air Jordan 4 Retro Reimagined Bred will release on Saturday,
					February 17, 2024. Your best opportunity to get these right now is by
					entering raffles and waiting for the official releases.
				</p>
				<button
					type="button"
					className="mt-4 flex items-center space-x-1 rounded-full bg-black py-1 pr-1 pl-4 text-xs font-bold text-white dark:bg-zinc-800"
				>
					<span>Buy now </span>
					<span className="rounded-full bg-zinc-700 px-2 py-0 text-[0.6rem] text-white">
						$100
					</span>
				</button>
			</BackgroundGradient>
		</div>
	);
}
