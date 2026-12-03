'use client';

import { Play, Square, SquareTerminal, Terminal, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
	buildSandboxedPythonDoc,
	buildSandboxedWebDoc,
	type ConsoleEntry,
	detectRunnerTarget,
	type RunnerMessage,
} from '@/utils/sandbox-runner';

const MAX_STDIN_HEIGHT = 160;

function resizeStdinTextarea(el: HTMLTextAreaElement | null) {
	if (!el) return;
	el.style.height = 'auto';
	const nextHeight = Math.min(el.scrollHeight, MAX_STDIN_HEIGHT);
	el.style.height = `${nextHeight}px`;
	el.style.overflowY = el.scrollHeight > MAX_STDIN_HEIGHT ? 'auto' : 'hidden';
}

interface CodeRunnerDrawerProps {
	codeText: string;
	language: string;
	isStreaming: boolean;
}

export function CodeRunnerDrawer({
	codeText,
	language,
	isStreaming,
}: CodeRunnerDrawerProps) {
	const [isRunning, setIsRunning] = useState(false);
	const [logs, setLogs] = useState<ConsoleEntry[]>([]);
	const [sandboxDoc, setSandboxDoc] = useState<string | null>(null);
	const [stdin, setStdin] = useState('');
	const [runKey, setRunKey] = useState(0);
	const iframeRef = useRef<HTMLIFrameElement>(null);
	const stdinRef = useRef<HTMLTextAreaElement | null>(null);
	const runTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const target = detectRunnerTarget(language);
	const cleanCode = codeText.replace(/\n$/, '');

	const syncStdinHeight = useCallback(() => {
		resizeStdinTextarea(stdinRef.current);
	}, []);

	useEffect(() => {
		const frame = window.requestAnimationFrame(syncStdinHeight);
		return () => window.cancelAnimationFrame(frame);
	}, [stdin, syncStdinHeight]);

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
		<div className="mt-2.5 rounded-2xl border border-indigo-500/20 bg-zinc-950/95 p-3.5 text-sm shadow-lg shadow-black/25">
			<div className="flex flex-wrap items-center justify-between gap-2.5">
				<div className="flex items-center gap-2">
					<SquareTerminal className="h-4 w-4 shrink-0 text-indigo-400" />
					<span className="font-mono text-sm font-medium text-zinc-200">
						{target === 'web'
							? 'Browser Sandbox'
							: target === 'python'
								? 'Python (Pyodide)'
								: `${language || 'Code'} Runner`}
					</span>
				</div>

				<div className="flex items-center gap-2">
					{sandboxDoc && (
						<button
							type="button"
							onClick={handleStop}
							aria-label={isRunning ? 'Stop runner' : 'Close sandbox'}
							title={isRunning ? 'Stop runner' : 'Close sandbox'}
							className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
								isRunning
									? 'bg-rose-500/15 text-rose-300 hover:bg-rose-500/25'
									: 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
							}`}
						>
							{isRunning ? (
								<Square className="h-3.5 w-3.5" />
							) : (
								<X className="h-3.5 w-3.5" />
							)}
							<span>{isRunning ? 'Stop' : 'Close'}</span>
						</button>
					)}
					<button
						type="button"
						onClick={handleRun}
						disabled={isRunning || isStreaming}
						className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/30 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
					>
						<Play className="h-3.5 w-3.5" />
						<span>{isRunning ? 'Running...' : 'Run'}</span>
					</button>
				</div>
			</div>

			{target !== 'backend' && (
				<label className="mt-3 block text-sm text-zinc-300">
					<span className="mb-1.5 block font-medium">
						Program input <span className="text-zinc-500">(optional)</span>
					</span>
					<textarea
						ref={stdinRef}
						value={stdin}
						onChange={(event) => {
							setStdin(event.target.value);
							syncStdinHeight();
						}}
						rows={1}
						placeholder="Type each input value on a new line…"
						className="block max-h-40 min-h-10 w-full resize-none rounded-xl border border-zinc-800 bg-black/75 px-3 py-2 font-mono text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-500 transition focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/40 focus:outline-none"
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
					className="mt-3 h-48 w-full rounded-xl border border-zinc-800 bg-zinc-950"
				/>
			)}

			{logs.length > 0 && (
				<div className="mt-3 rounded-xl border border-zinc-800/90 bg-black/75 p-3 font-mono text-sm">
					<div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-zinc-400 uppercase">
						<Terminal className="h-3.5 w-3.5 text-indigo-400" />
						<span>Output</span>
					</div>
					<div className="max-h-48 space-y-1.5 overflow-y-auto leading-relaxed">
						{logs.map((entry, idx) => (
							<div
								key={idx}
								className={`whitespace-pre-wrap ${
									entry.level === 'error'
										? 'text-rose-400'
										: entry.level === 'warn'
											? 'text-amber-300'
											: 'text-zinc-100'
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
