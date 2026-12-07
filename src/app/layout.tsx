import {
	AlertTriangle,
	CheckCircle2,
	Info,
	LoaderCircle,
	X,
	XCircle,
} from 'lucide-react';
import type { Metadata, Viewport } from 'next';
import {
	Geist,
	Geist_Mono,
	Plus_Jakarta_Sans,
	Poppins,
} from 'next/font/google';
import QueryProvider from '@/components/providers/queryProvider';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import { siteUrl } from '@/lib/seo';
import './globals.css';

const jakartaSans = Plus_Jakarta_Sans({
	variable: '--font-jakarta',
	subsets: ['latin'],
	weight: ['400', '500', '600', '700'],
});

const poppins = Poppins({
	variable: '--font-poppins',
	subsets: ['latin'],
	weight: ['400', '500', '600', '700'],
});

const geistSans = Geist({
	variable: '--font-geist-sans',
	subsets: ['latin'],
});

const geistMono = Geist_Mono({
	variable: '--font-geist-mono',
	subsets: ['latin'],
});

export const metadata: Metadata = {
	metadataBase: siteUrl,
	title: {
		default: 'Lumina AI - Workspace',
		template: '%s | Lumina AI',
	},
	description:
		'Chat with leading AI models, run Python in a browser sandbox, explore prompt starters, and track your workspace usage with Lumina AI.',
	keywords: [
		'Lumina AI',
		'multi-model AI chat',
		'AI workspace',
		'Python code sandbox',
		'prompt starters',
		'AI usage analytics',
	],
	openGraph: {
		type: 'website',
		siteName: 'Lumina AI',
		title: 'Lumina AI - Workspace',
		description:
			'One workspace for multi-model AI chat, browser-based Python, prompt starters, and usage insights.',
		images: [
			{
				url: '/opengraph-image',
				width: 1200,
				height: 630,
				alt: 'Lumina AI workspace',
			},
		],
	},
	twitter: {
		card: 'summary_large_image',
		title: 'Lumina AI - Workspace',
		description:
			'One workspace for multi-model AI chat, browser-based Python, prompt starters, and usage insights.',
		images: ['/opengraph-image'],
	},
	manifest: '/manifest.json',
	appleWebApp: {
		capable: true,
		statusBarStyle: 'black-translucent',
		title: 'Lumina',
	},
	icons: {
		icon: [
			{ url: '/favicon-196x196.png', sizes: '196x196', type: 'image/png' },
			{ url: '/favicon-512x512.png', sizes: '512x512', type: 'image/png' },
		],
		apple: [
			{ url: '/favicon-196x196.png', sizes: '196x196', type: 'image/png' },
		],
	},
};

export const viewport: Viewport = {
	themeColor: '#2563EB',
};

export default function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<html
			lang="en"
			suppressHydrationWarning
			className={`${jakartaSans.variable} ${poppins.variable} ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
		>
			<body className="min-h-full flex flex-col font-sans bg-background text-foreground">
				<ThemeProvider
					attribute="class"
					defaultTheme="dark"
					enableSystem
					disableTransitionOnChange
				>
					<QueryProvider>
						{children}
						<Toaster
							position="top-right"
							closeButton
							icons={{
								success: (
									<CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
								),
								error: <XCircle className="h-4 w-4 shrink-0 text-red-400" />,
								warning: (
									<AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
								),
								info: <Info className="h-4 w-4 shrink-0 text-sky-400" />,
								loading: (
									<LoaderCircle
										aria-hidden="true"
										className="h-4 w-4 shrink-0 animate-spin text-[var(--brand)]"
									/>
								),
								close: <X className="h-3.5 w-3.5" />,
							}}
							toastOptions={{
								style: {
									background: 'var(--card)',
									color: 'var(--card-foreground)',
									border: '1px solid var(--border)',
								},
								classNames: {
									toast:
										'group !rounded-2xl !bg-card/95 !text-card-foreground !border-border/80 !shadow-xl !backdrop-blur-md !p-5 !pr-10 !font-sans !items-start !gap-3.5',
									content: 'flex flex-col gap-1 min-w-0 flex-1',
									title: '!text-sm !font-medium !leading-snug !text-foreground',
									description:
										'!text-xs !leading-relaxed !text-muted-foreground',
									icon: '!mt-0.5 !h-4 !w-4 !shrink-0 flex items-center justify-center',
									loader:
										'!mt-0.5 !h-4 !w-4 !shrink-0 flex items-center justify-center !relative !inset-auto !transform-none',
									actionButton:
										'!mt-2 !h-7 !rounded-lg !bg-[var(--brand)] !px-3 !text-xs !font-medium !text-[var(--brand-foreground)] hover:opacity-90 !transition-opacity !shrink-0 !self-center',
									cancelButton:
										'!mt-2 !h-7 !rounded-lg !border !border-border !bg-muted/60 !px-3 !text-xs !font-medium !text-muted-foreground hover:!text-foreground !transition-colors !shrink-0 !self-center',
									closeButton:
										'!left-auto !right-3 !top-3 !transform-none !h-6 !w-6 !rounded-lg !border !border-transparent !bg-transparent !text-muted-foreground/80 hover:!border-border/70 hover:!bg-muted/60 hover:!text-foreground !transition-colors',
									default:
										'!bg-card/95 !text-card-foreground !border-border/80',
									success:
										'!bg-card/95 !text-card-foreground !border-border/80',
									error: '!bg-card/95 !text-card-foreground !border-border/80',
									warning:
										'!bg-card/95 !text-card-foreground !border-border/80',
									info: '!bg-card/95 !text-card-foreground !border-border/80',
									loading:
										'!bg-card/95 !text-card-foreground !border-border/80',
								},
							}}
						/>
					</QueryProvider>
				</ThemeProvider>
			</body>
		</html>
	);
}
