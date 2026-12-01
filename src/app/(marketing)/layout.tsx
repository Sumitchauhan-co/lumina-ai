import Footer from '@/components/landing/Footer';
import Navbar from '@/components/landing/Navbar';
import type React from 'react';

export default function MarketingLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<div className="flex min-h-screen flex-col bg-background text-foreground">
			<Navbar />
			<main className="flex-1">{children}</main>
			<Footer />
		</div>
	);
}
