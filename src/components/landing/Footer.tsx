import Link from 'next/link';
import React from 'react';
import Lumina from '../icon';

interface FooterLinkItem {
	name: string;
	href: string;
	external?: boolean;
}

interface FooterLinkGroup {
	title: string;
	links: FooterLinkItem[];
}

const FOOTER_LINKS: FooterLinkGroup[] = [
	{
		title: 'Product',
		links: [
			{ name: 'Features', href: '/#features' },
			{ name: 'Workspace Preview', href: '/#workspace' },
			{ name: 'Supported Models', href: '/#models' },
			{ name: 'FAQs', href: '/#faqs' },
		],
	},
	{
		title: 'Socials',
		links: [
			{
				name: 'GitHub',
				href: 'https://github.com/Sumitchauhan-co',
				external: true,
			},
			{
				name: 'X',
				href: 'https://x.com/SUMITCH433',
				external: true,
			},
			{
				name: 'LinkedIn',
				href: 'https://www.linkedin.com/in/sumit-chauhan-10679a384?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=android_app',
				external: true,
			},
		],
	},
	{
		title: 'Legal',
		links: [
			{ name: 'Privacy Policy', href: '/privacy' },
			{ name: 'Terms of Service', href: '/terms' },
			{ name: 'Cookie Policy', href: '/cookies' },
		],
	},
	{
		title: 'Account',
		links: [
			{ name: 'Dashboard', href: '/dashboard' },
			{ name: 'Workspace', href: '/home' },
			{ name: 'Sign Up', href: '/sign-up' },
			{ name: 'Sign In', href: '/sign-in' },
		],
	},
];

export function Footer() {
	const COPYRIGHT_YEAR = 2026;

	return (
		<footer className="relative w-full overflow-hidden border-t border-border/70 bg-background pt-12 pb-28 transition-colors duration-200 sm:pt-20 md:pb-36">
			{/* Main Footer Grid Container */}
			<div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6">
				<div className="grid grid-cols-1 items-start gap-12 md:grid-cols-12 md:gap-6">
					{/* Left Column: Brand Info */}
					<div className="flex flex-col space-y-4 md:col-span-4">
						<Link
							href="/"
							className="flex w-fit items-center gap-2.5"
						>
							<Lumina size="sm" />
							<span className="select-none text-xl font-bold tracking-tight text-foreground">
								Lumina AI
							</span>
						</Link>

						<p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
							Multi-model AI workspace with a browser Python sandbox, prompt
							starters, and transparent monthly token tracking.
						</p>

						<p className="text-xs text-muted-foreground">
							© {COPYRIGHT_YEAR} Lumina AI. All rights reserved.
						</p>
					</div>

					{/* Right Columns: Links Matrix */}
					<div className="grid grid-cols-2 gap-8 sm:grid-cols-4 md:col-span-8 md:pl-6">
						{FOOTER_LINKS.map((group) => (
							<div
								key={group.title}
								className="flex flex-col space-y-4"
							>
								<h3 className="text-sm font-semibold tracking-tight text-foreground">
									{group.title}
								</h3>
								<ul className="flex flex-col space-y-3">
									{group.links.map((link) => (
										<li key={link.name}>
											{link.external ? (
												<a
													href={link.href}
													target="_blank"
													rel="noopener noreferrer"
													className="text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
												>
													{link.name}
												</a>
											) : (
												<Link
													href={link.href}
													className="text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
												>
													{link.name}
												</Link>
											)}
										</li>
									))}
								</ul>
							</div>
						))}
					</div>
				</div>
			</div>

			{/* Oversized Background Brand Wordmark */}
			<div
				aria-hidden="true"
				className="pointer-events-none absolute bottom-0 left-1/2 z-0 flex h-fit w-full -translate-x-1/2 translate-y-4 select-none items-center justify-center overflow-hidden sm:translate-y-8 md:translate-y-12"
			>
				<span className="transform-gpu whitespace-nowrap text-[5.5rem] leading-none font-black tracking-tighter text-foreground opacity-[0.035] select-none sm:text-[9.5rem] md:text-[12.5rem] lg:text-[16rem] xl:text-[19rem]">
					Lumina AI
				</span>
			</div>
		</footer>
	);
}

export default Footer;
