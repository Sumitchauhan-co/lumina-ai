'use client';

import { code } from '@streamdown/code';
import {
	Bot,
	Check,
	ChevronRight,
	Code,
	Copy,
	Cpu,
	Database,
	FileText,
	Pencil,
	Play,
	Sliders,
	Square,
	Terminal,
	X,
} from 'lucide-react';
import Image from 'next/image';
import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { defaultComponents, Streamdown } from 'streamdown';
import Lumina from '../icon';
import type { ChatAttachmentPreview } from '@/features/chat/models/chat.model';
import { useAuthStore } from '@/store/store';

interface PromptStarter {
	type: 'code' | 'database' | 'sliders' | 'cpu';
	title: string;
	desc: string;
	prompt: string;
}

const PROMPT_STARTERS: PromptStarter[] = [
	{
		type: 'code',
		title: 'Draft a Clear Email or Message',
		desc: 'Rewrite rough thoughts into a polite, concise note',
		prompt:
			'Help me write a clear, polite, and concise email or message. Ask me who it is for and what point I want to get across.',
	},
	{
		type: 'database',
		title: 'Summarize Notes or Articles',
		desc: 'Pull out key points, action items, and takeaways',
		prompt:
			'Summarize long notes or text into short bullet points with clear key takeaways and next steps.',
	},
	{
		type: 'sliders',
		title: 'Plan My Day or To-Do List',
		desc: 'Organize tasks by priority with realistic time blocks',
		prompt:
			'Help me organize my daily tasks into a practical priority list with simple time blocks.',
	},
	{
		type: 'cpu',
		title: 'Explain Anything Simply',
		desc: 'Break down a topic in plain language with examples',
		prompt:
			'Explain a topic in simple, everyday language with a quick real-world example—no jargon.',
	},
];

const formatFileSize = (size: number) => {
	if (size < 1024) return `${size} B`;
	if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
	return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

function getTimeBasedGreeting(): string {
	const hour = new Date().getHours();
	if (hour >= 5 && hour < 12) return 'Good morning';
	if (hour >= 12 && hour < 17) return 'Good afternoon';
	if (hour >= 17 && hour < 22) return 'Good evening';
	return 'Good night';
}

interface StarterIconProps {
	type: string;
}

function StarterIcon({ type }: StarterIconProps) {
	switch (type) {
		case 'code':
			return <Code className="h-4 w-4" />;
		case 'database':
			return <Database className="h-4 w-4" />;
		case 'sliders':
			return <Sliders className="h-4 w-4" />;
		case 'cpu':
			return <Cpu className="h-4 w-4" />;
		default:
			return <Code className="h-4 w-4" />;
	}
}

interface ConsoleEntry {
	level: 'log' | 'warn' | 'error';
	text: string;
}

interface RunnerMessage {
	__luminaRunner?: boolean;
	type?: 'output' | 'done';
	level?: ConsoleEntry['level'];
	text?: string;
}

function getCodeText(node: React.ReactNode): string {
	return React.Children.toArray(node)
		.map((child) => {
			if (typeof child === 'string' || typeof child === 'number') {
				return String(child);
			}
			if (React.isValidElement<{ children?: React.ReactNode }>(child)) {
				return getCodeText(child.props.children);
			}
			return '';
		})
		.join('');
}

type RunnerTarget = 'web' | 'python' | 'backend';

function detectRunnerTarget(language: string): RunnerTarget {
	const lang = language.toLowerCase();
	if (
		[
			'js',
			'javascript',
			'ts',
			'typescript',
			'jsx',
			'tsx',
			'html',
			'css',
		].includes(lang)
	) {
		return 'web';
	}
	if (['py', 'python', 'python3'].includes(lang)) {
		return 'python';
	}
	return 'backend';
}

function escapeScriptJson(value: string): string {
	return JSON.stringify(value)
		.replace(/</g, '\\u003c')
		.replace(/>/g, '\\u003e')
		.replace(/&/g, '\\u0026');
}

function buildSandboxedWebDoc(
	codeStr: string,
	language: string,
	stdin: string,
): string {
	const lang = language.toLowerCase();
	const escapedSource = escapeScriptJson(codeStr);
	const escapedStdin = escapeScriptJson(stdin);
	const needsBabel = ['jsx', 'tsx', 'ts', 'typescript'].includes(lang);
	const needsReact = ['jsx', 'tsx'].includes(lang);
	const extension =
		lang === 'typescript' ? 'ts' : lang === 'javascript' ? 'js' : lang;
	const fileName = `snippet.${extension.replace(/[^a-z0-9]/g, '') || 'js'}`;

	const bodySnippet =
		lang === 'html'
			? codeStr
			: lang === 'css'
				? `<style>${codeStr}</style><div style="font-family:sans-serif;padding:12px;">CSS preview rendered.</div>`
				: `<div id="root"></div>`;

	const frameworkScripts = needsReact
		? `<script src="https://unpkg.com/react@18.3.1/umd/react.development.js" referrerpolicy="no-referrer"></script>
<script src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.development.js" referrerpolicy="no-referrer"></script>`
		: '';
	const babelScript = needsBabel
		? '<script src="https://unpkg.com/@babel/standalone@7.26.10/babel.min.js" referrerpolicy="no-referrer"></script>'
		: '';
	const transpile = needsBabel
		? `const compiled = window.Babel.transform(rawCode, {
						presets: ${
							lang === 'tsx' || lang === 'ts' || lang === 'typescript'
								? `[['env', { modules: 'commonjs' }], 'typescript'${needsReact ? `, ['react', { runtime: 'classic' }]` : ''}]`
								: `[['env', { modules: 'commonjs' }], ['react', { runtime: 'classic' }]]`
						},
						filename: ${JSON.stringify(fileName)},
					}).code;`
		: 'const compiled = rawCode;';
	const scriptSnippet =
		lang === 'html' || lang === 'css'
			? ''
			: `
<script>
(async () => {
  const post = (type, extra = {}) => window.parent.postMessage({ __luminaRunner: true, type, ...extra }, '*');
  try {
    const rawCode = ${escapedSource};
    ${transpile}
    const localModule = { exports: {} };
    const localRequire = (name) => {
      if (name === 'react') return window.React;
      if (name === 'react-dom') return window.ReactDOM;
      if (name === 'react-dom/client') return { createRoot: window.ReactDOM?.createRoot };
      throw new Error('The browser sandbox does not provide the "' + name + '" package.');
    };
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    await new AsyncFunction('require', 'module', 'exports', 'React', 'ReactDOM', compiled)(
      localRequire, localModule, localModule.exports, window.React, window.ReactDOM
    );
    const exportedComponent = localModule.exports?.default;
    const root = document.getElementById('root');
    if (typeof exportedComponent === 'function' && root && window.ReactDOM?.createRoot) {
      window.ReactDOM.createRoot(root).render(window.React.createElement(exportedComponent));
    }
  } catch (error) {
    console.error(error);
  } finally {
    post('done');
  }
})();
</script>`;
	const scriptSources = [
		"'unsafe-inline'",
		"'unsafe-eval'",
		...(needsBabel || needsReact ? ['https://unpkg.com'] : []),
	].join(' ');

	return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${scriptSources}; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none';" />
<style>
  body {
    margin: 0;
    padding: 12px;
    background: #09090b;
    color: #f4f4f5;
    font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
    font-size: 13px;
  }
</style>
${frameworkScripts}
${babelScript}
</head>
<body>
<script>
(function() {
  const post = (type, extra = {}) => window.parent.postMessage({ __luminaRunner: true, type, ...extra }, '*');
  const inputs = ${escapedStdin}.split(/\\r?\\n/);
  function sendLog(level, args) {
    const text = Array.from(args).map((item) => {
      if (typeof item === 'string') return item;
      if (item instanceof Error) return item.stack || item.message;
      try { return JSON.stringify(item, null, 2); } catch { return String(item); }
    }).join(' ');
    post('output', { level, text });
  }
  console.log = (...a) => sendLog('log', a);
  console.warn = (...a) => sendLog('warn', a);
  console.error = (...a) => sendLog('error', a);
  window.prompt = () => inputs.shift() ?? null;
  window.onerror = (msg, _src, line, col, err) => {
    sendLog('error', [err?.stack || msg + (line ? ' (line ' + line + ':' + col + ')' : '')]);
    return true;
  };
  window.addEventListener('unhandledrejection', (event) => {
    sendLog('error', [event.reason]);
    event.preventDefault();
  });
})();
</script>
${bodySnippet}
${scriptSnippet}
${lang === 'html' || lang === 'css' ? "<script>window.parent.postMessage({ __luminaRunner: true, type: 'done' }, '*');</script>" : ''}
</body>
</html>`;
}

function buildSandboxedPythonDoc(codeStr: string, stdin: string): string {
	return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https://cdn.jsdelivr.net; connect-src https://cdn.jsdelivr.net; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; form-action 'none'; base-uri 'none'; object-src 'none';" />
<style>
  body {
    margin: 0;
    padding: 12px;
    background: #09090b;
    color: #f4f4f5;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13px;
  }
  pre {
    margin: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
</style>
</head>
<body>
<pre id="runner-output">Loading Python runtime…</pre>
<script>
(async () => {
  const output = document.getElementById('runner-output');
  const post = (type, extra = {}) => {
    if (type === 'output' && typeof extra.text === 'string') {
      if (output.textContent === 'Loading Python runtime…' || output.textContent === 'Running Python code…') {
        output.textContent = '';
      }
      output.textContent = (output.textContent + extra.text).slice(-20000);
    }
    window.parent.postMessage({ __luminaRunner: true, type, ...extra }, '*');
  };
  try {
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
      script.referrerPolicy = 'no-referrer';
      script.onload = resolve;
      script.onerror = () => reject(new Error('Could not load Pyodide from cdn.jsdelivr.net.'));
      document.head.appendChild(script);
    });
    const pyodide = await loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/' });
    output.textContent = 'Running Python code…';
    const input = new TextEncoder().encode(${escapeScriptJson(stdin)} + '\\n');
    let inputIndex = 0;
    pyodide.setStdin({
      read: (buffer) => {
        const bytesAvailable = input.length - inputIndex;
        if (bytesAvailable === 0) return 0;
        const bytesToRead = Math.min(buffer.length, bytesAvailable);
        buffer.set(input.subarray(inputIndex, inputIndex + bytesToRead));
        inputIndex += bytesToRead;
        return bytesToRead;
      },
    });
    pyodide.setStdout({ batched: (text) => post('output', { level: 'log', text }) });
    pyodide.setStderr({ batched: (text) => post('output', { level: 'error', text }) });
    const result = await pyodide.runPythonAsync(${escapeScriptJson(codeStr)});
    if (result !== undefined && result !== null) {
      post('output', { level: 'log', text: String(result) });
      if (typeof result.destroy === 'function') result.destroy();
    }
  } catch (error) {
    post('output', { level: 'error', text: error && error.stack ? error.stack : String(error) });
  } finally {
    if (output.textContent === 'Loading Python runtime…' || output.textContent === 'Running Python code…') {
      output.textContent = 'Execution finished with no output.';
    }
    post('done');
  }
})();
</script>
</body>
</html>`;
}

function CodeRunnerDrawer({
	codeText,
	language,
	isStreaming,
}: {
	codeText: string;
	language: string;
	isStreaming: boolean;
}) {
	const [isRunning, setIsRunning] = useState(false);
	const [logs, setLogs] = useState<ConsoleEntry[]>([]);
	const [sandboxDoc, setSandboxDoc] = useState<string | null>(null);
	const [stdin, setStdin] = useState('');
	const [runKey, setRunKey] = useState(0);
	const iframeRef = useRef<HTMLIFrameElement>(null);
	const runTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const target = detectRunnerTarget(language);
	const cleanCode = codeText.replace(/\n$/, '');

	useEffect(() => {
		const onMessage = (event: MessageEvent<RunnerMessage>) => {
			if (
				event.origin !== 'null' ||
				event.source !== iframeRef.current?.contentWindow
			) {
				return;
			}
			const data = event.data;
			if (!data?.__luminaRunner) return;
			if (data.type === 'done') {
				if (runTimeoutRef.current) {
					clearTimeout(runTimeoutRef.current);
					runTimeoutRef.current = null;
				}
				setIsRunning(false);
				setLogs((current) =>
					current.length > 0
						? current
						: [{ level: 'log', text: 'Executed with no output.' }],
				);
				return;
			}
			const { level, text } = data;
			if (
				data.type !== 'output' ||
				typeof text !== 'string' ||
				(level !== 'log' && level !== 'warn' && level !== 'error')
			) {
				return;
			}
			setLogs((prev) => [
				...prev.slice(-199),
				{ level, text: text.slice(0, 4000) },
			]);
		};
		window.addEventListener('message', onMessage);
		return () => {
			window.removeEventListener('message', onMessage);
			if (runTimeoutRef.current) clearTimeout(runTimeoutRef.current);
		};
	}, []);

	const handleRun = () => {
		if (runTimeoutRef.current) {
			clearTimeout(runTimeoutRef.current);
			runTimeoutRef.current = null;
		}
		setLogs([]);
		setSandboxDoc(null);
		setIsRunning(false);
		if (target === 'backend') {
			setLogs([
				{
					level: 'error',
					text: `${language || 'This language'} needs a configured isolated runner. Only browser and Python snippets are enabled here.`,
				},
			]);
			return;
		}

		setIsRunning(true);
		if (target === 'python') {
			runTimeoutRef.current = setTimeout(() => {
				setLogs([
					{
						level: 'error',
						text: 'Python did not respond within 60 seconds. Check your connection to cdn.jsdelivr.net and retry.',
					},
				]);
				setIsRunning(false);
				runTimeoutRef.current = null;
			}, 60_000);
		}
		setSandboxDoc(
			target === 'python'
				? buildSandboxedPythonDoc(cleanCode, stdin)
				: buildSandboxedWebDoc(cleanCode, language, stdin),
		);
		setRunKey((current) => current + 1);
	};

	const handleStop = () => {
		if (runTimeoutRef.current) {
			clearTimeout(runTimeoutRef.current);
			runTimeoutRef.current = null;
		}
		setSandboxDoc(null);
		setIsRunning(false);
	};

	return (
		<div className="mt-1.5 rounded-xl border border-zinc-800 bg-zinc-950/95 p-2.5 text-xs">
			<div className="flex items-center justify-between gap-2">
				<span className="font-mono text-[11px] text-zinc-400">
					{target === 'web'
						? 'Browser Sandbox'
						: target === 'python'
							? 'Python (Pyodide)'
							: `${language || 'Code'} Runner`}
				</span>
				<div className="flex items-center gap-1.5">
					{sandboxDoc && (
						<button
							type="button"
							onClick={handleStop}
							aria-label={isRunning ? 'Stop runner' : 'Close sandbox'}
							title={isRunning ? 'Stop runner' : 'Close sandbox'}
							className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
								isRunning
									? 'bg-rose-500/15 text-rose-300 hover:bg-rose-500/25'
									: 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
							}`}
						>
							{isRunning ? (
								<Square className="h-3 w-3" />
							) : (
								<X className="h-3 w-3" />
							)}
							<span>{isRunning ? 'Stop' : 'Close'}</span>
						</button>
					)}
					<button
						type="button"
						onClick={() => void handleRun()}
						disabled={isRunning || isStreaming}
						className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
					>
						<Play className="h-3 w-3" />
						<span>{isRunning ? 'Running...' : 'Run'}</span>
					</button>
				</div>
			</div>

			{target !== 'backend' && (
				<label className="mt-2 block text-[11px] text-zinc-400">
					Program input (optional)
					<textarea
						value={stdin}
						onChange={(event) => setStdin(event.target.value)}
						rows={2}
						placeholder="One input line per prompt"
						className="mt-1 block w-full resize-y rounded-md border border-zinc-800 bg-black/70 px-2 py-1.5 font-mono text-[11px] text-zinc-200 placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none"
					/>
				</label>
			)}

			{sandboxDoc && (
				<iframe
					ref={iframeRef}
					key={runKey}
					srcDoc={sandboxDoc}
					sandbox="allow-scripts"
					title="Sandboxed code preview"
					onError={() => {
						setLogs([
							{ level: 'error', text: 'The sandbox could not be loaded.' },
						]);
						if (runTimeoutRef.current) {
							clearTimeout(runTimeoutRef.current);
							runTimeoutRef.current = null;
						}
						setIsRunning(false);
					}}
					className="mt-2.5 h-40 w-full rounded-lg border border-zinc-800 bg-zinc-950"
				/>
			)}

			{logs.length > 0 && (
				<div className="mt-2.5 rounded-lg border border-zinc-800/90 bg-black/70 p-2.5 font-mono text-[11px]">
					<div className="mb-1 flex items-center gap-1 text-zinc-400">
						<Terminal className="h-3 w-3 text-indigo-400" />
						<span>Output</span>
					</div>
					<div className="max-h-40 space-y-1 overflow-y-auto">
						{logs.map((entry, idx) => (
							<div
								key={idx}
								className={`whitespace-pre-wrap ${
									entry.level === 'error'
										? 'text-rose-400'
										: entry.level === 'warn'
											? 'text-amber-300'
											: 'text-zinc-200'
								}`}
							>
								{entry.text}
							</div>
						))}
					</div>
				</div>
			)}
		</div>
	);
}

interface Message {
	id: string;
	role: 'user' | 'assistant';
	content: string;
	model?: string;
	timestamp: string;
	attachments?: ChatAttachmentPreview[];
}

interface SelectedModel {
	id: string;
	name: string;
}

interface ChatProps {
	messages: Message[];
	isGenerating: boolean;
	selectedModel: SelectedModel;
	editingMessageId: string | null;
	editingContent: string;
	isSavingEdit: boolean;
	onStartEdit: (message: Message) => void;
	onEditingContentChange: (content: string) => void;
	onSaveEdit: () => void;
	onCancelEdit: () => void;
	handleSendMessage: (prompt: string) => void;
	messagesEndRef: React.RefObject<HTMLDivElement | null>;
}

export default function Chat({
	messages,
	isGenerating,
	selectedModel,
	editingMessageId,
	editingContent,
	isSavingEdit,
	onStartEdit,
	onEditingContentChange,
	onSaveEdit,
	onCancelEdit,
	handleSendMessage,
	messagesEndRef,
}: ChatProps) {
	const [copiedId, setCopiedId] = useState<string | null>(null);
	const [greeting] = useState<string>(() => getTimeBasedGreeting());

	const handleCopy = async (content: string, id: string) => {
		try {
			await navigator.clipboard.writeText(content);
			setCopiedId(id);
			toast.success('Message copied to clipboard');
			setTimeout(() => setCopiedId(null), 2000);
		} catch {
			toast.error('Unable to copy message');
		}
	};

	const user = useAuthStore((s) => s.user);

	return (
		<div className="scrollbar-thin scrollbar-thumb-zinc-800 flex-1 space-y-6 overflow-y-auto p-4 md:p-6">
			{messages.length === 0 ? (
				<div className="animate-in fade-in mx-auto max-w-3xl space-y-8 py-8 duration-300 sm:py-12">
					<div className="space-y-3 text-center">
						<div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-400">
							<Lumina className="h-6 w-6" /> Lumina AI
						</div>
						<h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl dark:text-white">
							{greeting},{' '}
							<span className="bg-linear-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
								{user?.firstName || 'Unknown'}
							</span>
						</h1>
						<p className="mx-auto max-w-lg text-sm text-muted-foreground">
							What would you like to build or analyze today? Select a prompt
							starter below or type your custom query.
						</p>
					</div>

					<div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
						{PROMPT_STARTERS.map((starter: PromptStarter, idx: number) => (
							<button
								key={idx}
								type="button"
								onClick={() => handleSendMessage(starter.prompt)}
								className="group flex flex-col justify-between space-y-2 rounded-2xl border border-border/80 bg-card p-4 text-left transition-all hover:border-indigo-500/40 hover:bg-muted dark:bg-zinc-900/60 dark:hover:bg-zinc-800"
							>
								<div className="flex items-center justify-between">
									<div className="rounded-xl bg-muted p-2 text-indigo-400 transition group-hover:bg-indigo-600 group-hover:text-white dark:bg-zinc-800">
										<StarterIcon type={starter.type} />
									</div>
									<ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-400" />
								</div>
								<div>
									<h3 className="text-xs font-bold text-foreground transition group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-300">
										{starter.title}
									</h3>
									<p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
										{starter.desc}
									</p>
								</div>
							</button>
						))}
					</div>
				</div>
			) : (
				<div className="mx-auto max-w-3xl space-y-8 pb-6">
					{messages.map((msg: Message, idx: number) => {
						const isMessageStreaming =
							isGenerating &&
							msg.role === 'assistant' &&
							idx === messages.length - 1;
						const isEditingThisMessage = editingMessageId === msg.id;

						return (
							<div
								key={msg.id}
								className="w-full"
							>
								{msg.role === 'user' ? (
									<div className="flex flex-col items-end space-y-1">
										<div
											className={`flex items-start gap-2 ${
												isEditingThisMessage
													? 'w-full'
													: 'max-w-full sm:max-w-[85%]'
											}`}
										>
											{!isEditingThisMessage && (
												<button
													type="button"
													disabled={
														isGenerating ||
														isSavingEdit ||
														editingMessageId !== null
													}
													onClick={() => onStartEdit(msg)}
													className="mt-2 rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
													title="Edit prompt"
													aria-label="Edit prompt"
												>
													<Pencil className="h-4 w-4" />
												</button>
											)}
											<div
												className={`min-w-0 rounded-2xl bg-linear-to-r from-indigo-600 to-violet-600 p-3 text-sm leading-relaxed text-white shadow-sm sm:text-base ${
													isEditingThisMessage ? 'w-full flex-1' : 'flex-1'
												}`}
											>
												{isEditingThisMessage ? (
													<div className="w-full space-y-2">
														<textarea
															value={editingContent}
															onChange={(event) =>
																onEditingContentChange(event.target.value)
															}
															rows={Math.min(
																10,
																Math.max(2, editingContent.split('\n').length),
															)}
															autoFocus
															className="block w-full resize-none border-0 bg-transparent p-0 font-sans text-sm leading-relaxed text-white shadow-none ring-0 outline-none focus:border-0 focus:ring-0 focus:outline-none focus-visible:border-0 focus-visible:ring-0 focus-visible:outline-none sm:text-base"
														/>
														<div className="flex justify-end gap-2 pt-1">
															<button
																type="button"
																disabled={isSavingEdit}
																onClick={onCancelEdit}
																className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20 disabled:opacity-50"
															>
																Cancel
															</button>
															<button
																type="button"
																disabled={
																	isSavingEdit || !editingContent.trim()
																}
																onClick={onSaveEdit}
																className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-white/90 disabled:opacity-50"
															>
																{isSavingEdit ? 'Saving...' : 'Save'}
															</button>
														</div>
													</div>
												) : (
													<>
														{msg.content && (
															<div className="font-sans whitespace-pre-wrap">
																{msg.content}
															</div>
														)}
													</>
												)}
												{msg.attachments && msg.attachments.length > 0 && (
													<div className="mt-2 flex flex-wrap gap-2">
														{msg.attachments.map(
															(attachment, attachmentIndex) => (
																<div
																	key={`${attachment.filename}-${attachmentIndex}`}
																	className="flex max-w-full items-center gap-2 rounded-xl border border-white/20 bg-black/10 p-2"
																>
																	{attachment.type === 'image' &&
																	attachment.dataUrl ? (
																		<Image
																			src={attachment.dataUrl}
																			alt={attachment.filename}
																			width={56}
																			height={56}
																			unoptimized
																			className="h-14 w-14 shrink-0 rounded-lg object-cover"
																		/>
																	) : (
																		<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/10">
																			<FileText className="h-5 w-5" />
																		</div>
																	)}
																	<div className="min-w-0">
																		<p className="max-w-48 truncate text-xs font-semibold">
																			{attachment.filename}
																		</p>
																		<p className="text-[10px] text-white/75">
																			{attachment.type === 'pdf'
																				? 'PDF'
																				: attachment.mimeType || 'File'}{' '}
																			· {formatFileSize(attachment.size)}
																		</p>
																	</div>
																</div>
															),
														)}
													</div>
												)}
											</div>
										</div>
										<div className="pr-1 text-[11px] text-muted-foreground">
											{msg.timestamp}
										</div>
									</div>
								) : (
									<div className="flex flex-col space-y-3 text-sm leading-relaxed text-foreground sm:text-base dark:text-zinc-200">
										<div className="pointer-events-auto min-w-0">
											<Streamdown
												plugins={{ code }}
												isAnimating={isMessageStreaming}
												controls={{
													code: {
														copy: {
															onCopy: () =>
																toast.success('Code copied to clipboard'),
															onError: (error) =>
																toast.error(
																	error.message
																		? `Unable to copy code: ${error.message}`
																		: 'Unable to copy code.',
																),
														},
														download: true,
													},
												}}
												components={{
													pre: ({ children, ...props }) => {
														const codeBlock = React.Children.toArray(
															children,
														).find((child) => React.isValidElement(child));
														const DefaultPre = defaultComponents.pre;
														const renderedBlock = (
															<DefaultPre {...props}>{children}</DefaultPre>
														);
														if (
															!React.isValidElement<{
																className?: string;
																children?: React.ReactNode;
															}>(codeBlock)
														) {
															return renderedBlock;
														}

														const match = /language-([^\s]+)/.exec(
															codeBlock.props.className || '',
														);
														return (
															<div className="space-y-2">
																{renderedBlock}
																<CodeRunnerDrawer
																	language={match?.[1] || 'text'}
																	codeText={getCodeText(
																		codeBlock.props.children,
																	)}
																	isStreaming={isMessageStreaming}
																/>
															</div>
														);
													},
												}}
											>
												{msg.content}
											</Streamdown>
										</div>

										<div className="flex items-center justify-between border-border/80 pt-1 text-xs text-muted-foreground">
											<button
												type="button"
												onClick={() => void handleCopy(msg.content, msg.id)}
												className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
												title="Copy AI Message"
											>
												{copiedId === msg.id ? (
													<>
														<Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
														<span className="text-foreground dark:text-zinc-200">
															Copied
														</span>
													</>
												) : (
													<>
														<Copy className="h-3.5 w-3.5" />
														<span>Copy</span>
													</>
												)}
											</button>

											<div className="flex items-center gap-3">
												<span className="rounded border border-indigo-500/20 bg-indigo-500/10 px-2 py-0.5 font-mono text-[11px] text-indigo-400">
													{msg.model || selectedModel.id}
												</span>
												<span>{msg.timestamp}</span>
											</div>
										</div>
									</div>
								)}
							</div>
						);
					})}

					{isGenerating && (
						<div className="flex animate-pulse items-center gap-3 py-2 text-sm text-muted-foreground">
							<div className="flex h-7 w-7 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400">
								<Bot className="h-4 w-4 animate-spin" />
							</div>
							<span>
								Generating streaming response via {selectedModel.name}...
							</span>
						</div>
					)}
					<div ref={messagesEndRef} />
				</div>
			)}
		</div>
	);
}
