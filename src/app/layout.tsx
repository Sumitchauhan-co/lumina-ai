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

const TOAST_SURFACE_CLASSES =
	'!bg-slate-200/95 !text-slate-900 !border !border-slate-300/90 dark:!bg-[#071124]/95 dark:!text-blue-50 dark:!border-[#12264d]';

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
			<body className="flex min-h-full flex-col bg-background font-sans text-foreground">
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
									<CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
								),
								error: (
									<XCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
								),
								warning: (
									<AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
								),
								info: (
									<Info className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
								),
								loading: (
									<LoaderCircle
										aria-hidden="true"
										className="h-4 w-4 shrink-0 animate-spin text-[var(--brand)]"
									/>
								),
								close: <X className="h-3.5 w-3.5" />,
							}}
							toastOptions={{
								classNames: {
									toast: `group !rounded-xl ${TOAST_SURFACE_CLASSES} !shadow-xl !backdrop-blur-md !p-3.5 !pr-8 !font-sans !items-start !gap-2.5`,
									content: 'flex flex-col gap-0.5 min-w-0 flex-1',
									title:
										'!text-sm !font-medium !leading-snug !text-slate-900 dark:!text-slate-100',
									icon: '!mt-0.5 !h-4 !w-4 !shrink-0 flex items-center justify-center',
									loader:
										'!mt-0.5 !h-4 !w-4 !shrink-0 flex items-center justify-center !relative !inset-auto !transform-none',
									actionButton:
										'!mt-1.5 !h-6.5 !rounded-md !bg-[var(--brand)] !px-2.5 !text-xs !font-medium !text-[var(--brand-foreground)] hover:opacity-90 !transition-opacity !shrink-0 !self-center',
									description:
										'!text-xs !leading-normal !text-slate-600 dark:!text-blue-200/75',
									cancelButton:
										'!mt-1.5 !h-6.5 !rounded-md !border !border-slate-300/90 !bg-slate-300/70 !px-2.5 !text-xs !font-medium !text-slate-800 hover:!bg-slate-300 dark:!border-[#12264d] dark:!bg-[#0b1936] dark:!text-blue-100 dark:!hover:!bg-[#10244d] !transition-colors !shrink-0 !self-center',
									closeButton:
										'!left-auto !right-2 !top-2 !transform-none !h-5 !w-5 !rounded-md !border !border-transparent !bg-transparent !text-slate-600 hover:!border-slate-300/90 hover:!bg-slate-300/60 hover:!text-slate-900 dark:!text-blue-200/80 dark:!hover:!border-[#12264d] dark:!hover:!bg-[#0b1936] dark:!hover:!text-white !transition-colors',
									default: TOAST_SURFACE_CLASSES,
									success: TOAST_SURFACE_CLASSES,
									error: TOAST_SURFACE_CLASSES,
									warning: TOAST_SURFACE_CLASSES,
									info: TOAST_SURFACE_CLASSES,
									loading: TOAST_SURFACE_CLASSES,
								},
							}}
						/>
					</QueryProvider>
				</ThemeProvider>
			</body>
		</html>
	);
}
