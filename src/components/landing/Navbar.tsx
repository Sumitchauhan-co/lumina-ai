'use client';

import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { ModeToggle } from '@/components/mode-toggle';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import Lumina from '../icon';

const NAV_LINKS = [
	{ label: 'Features', href: '/#features' },
	{ label: 'Models', href: '/#models' },
	{ label: 'Workspace', href: '/#workspace' },
	{ label: 'FAQs', href: '/#faqs' },
];

export function Navbar() {
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

	return (
		<header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/85 backdrop-blur-md">
			<div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
				{/* Leftmost: Brand Logo */}
				<Link
					href="/"
					aria-label="Lumina Home"
				>
					<Lumina aria-hidden="true" />
				</Link>

				{/* Center: Desktop Nav Links */}
				<nav
					aria-label="Primary navigation"
					className="hidden items-center gap-6 md:flex"
				>
					{NAV_LINKS.map((item) => (
						<Link
							key={item.href}
							href={item.href}
							className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
						>
							{item.label}
						</Link>
					))}
				</nav>

				{/* Rightmost: Theme Toggle + Bluish Sign In Button + Mobile Menu Trigger */}
				<div className="flex items-center gap-2 sm:gap-3">
					<Link
						href="/sign-in"
						className={cn(
							buttonVariants({ size: 'sm' }),
							'hidden bg-linear-to-r from-blue-600 to-indigo-600 font-medium text-white shadow-sm shadow-indigo-600/25 transition-all hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98] md:inline-flex',
						)}
					>
						Sign In
					</Link>

					<ModeToggle />

					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="md:hidden"
						onClick={() => setMobileMenuOpen((prev) => !prev)}
						aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
						aria-expanded={mobileMenuOpen}
					>
						{mobileMenuOpen ? (
							<X className="h-5 w-5" />
						) : (
							<Menu className="h-5 w-5" />
						)}
					</Button>
				</div>
			</div>

			{/* Mobile Dropdown Menu */}
			{mobileMenuOpen && (
				<div className="border-t border-border/80 bg-background/95 px-4 py-4 backdrop-blur-md md:hidden">
					<nav
						aria-label="Mobile navigation"
						className="flex flex-col space-y-2"
					>
						{NAV_LINKS.map((item) => (
							<Link
								key={item.href}
								href={item.href}
								onClick={() => setMobileMenuOpen(false)}
								className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
							>
								{item.label}
							</Link>
						))}
						<div className="pt-2">
							<Link
								href="/sign-in"
								onClick={() => setMobileMenuOpen(false)}
								className={cn(
									buttonVariants({ size: 'default' }),
									'w-full bg-linear-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-500 hover:to-indigo-500',
								)}
							>
								Sign In
							</Link>
						</div>
					</nav>
				</div>
			)}
		</header>
	);
}

export default Navbar;
