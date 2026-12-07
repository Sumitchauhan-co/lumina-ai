'use client';

import {
	CheckCircle2,
	FileText,
	Paperclip,
	Plus,
	Send,
	Sliders,
	Square,
	X,
} from 'lucide-react';
import Image from 'next/image';
import React, {
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import { toast } from 'sonner';
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '@/components/ui/popover';

export interface LLMModel {
	id: string;
	name: string;
	description: string;
	tier?: 'Free' | 'Pro';
	disabled?: boolean;
}

interface PromptProps {
	inputPrompt: string;
	setInputPrompt: (prompt: string) => void;
	attachments: File[];
	onAttachmentsChange: (attachments: File[]) => void;
	handleSendMessage: () => void;
	handleStopGenerating?: () => void;
	isGenerating: boolean;
	selectedModel: LLMModel;
	onHeightChange?: (height: number) => void;
	models?: LLMModel[];
	onSelectModel?: (model: LLMModel) => void;
}

const DEFAULT_MODELS: LLMModel[] = [
	{
		id: 'openai/gpt-4o-mini',
		name: 'GPT-4o Mini',
		description: 'Great for everyday tasks, fast answers, and general queries.',
	},
	{
		id: 'openai/gpt-4o',
		name: 'GPT-4o',
		description:
			'High-reasoning omni-model for complex code, logic, and synthesis.',
	},
];

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_WORDS = 1_000;
const MAX_TEXTAREA_HEIGHT = 132;
const ACCEPTED_TEXT_EXTENSIONS = new Set([
	'.txt',
	'.md',
	'.csv',
	'.json',
	'.ts',
	'.tsx',
	'.js',
	'.jsx',
	'.py',
	'.cpp',
	'.c',
	'.h',
	'.sql',
	'.html',
	'.css',
]);
const FILE_PICKER_ACCEPT =
	'application/pdf,.pdf,image/*,.txt,.md,.csv,.json,.ts,.tsx,.js,.jsx,.py,.cpp,.c,.h,.sql,.html,.css';

const formatFileSize = (size: number) => {
	if (size < 1024) return `${size} B`;
	if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
	return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

const clampToWordLimit = (value: string, maxWords = MAX_WORDS) => {
	const matches = [...value.matchAll(/\S+/gu)];
	if (matches.length <= maxWords) return value;

	const lastAllowedMatch = matches[maxWords - 1];
	const cutoffIndex =
		(lastAllowedMatch.index ?? 0) + lastAllowedMatch[0].length;
	return value.slice(0, cutoffIndex);
};

function ImagePreview({ file }: { file: File }) {
	const previewUrl = useMemo(() => URL.createObjectURL(file), [file]);

	useEffect(() => {
		return () => URL.revokeObjectURL(previewUrl);
	}, [previewUrl]);

	return (
		<Image
			src={previewUrl}
			alt={file.name}
			width={48}
			height={48}
			unoptimized
			className="h-12 w-12 shrink-0 rounded-xl object-cover"
		/>
	);
}

export default function Prompt({
	inputPrompt,
	setInputPrompt,
	attachments,
	onAttachmentsChange,
	handleSendMessage,
	handleStopGenerating,
	isGenerating,
	selectedModel,
	onHeightChange,
	models = DEFAULT_MODELS,
	onSelectModel,
}: PromptProps) {
	const fileInputRef = useRef<HTMLInputElement | null>(null);
	const textareaRef = useRef<HTMLTextAreaElement | null>(null);
	const promptContainerRef = useRef<HTMLDivElement | null>(null);
	const leftControlsRef = useRef<HTMLDivElement | null>(null);
	const rightControlsRef = useRef<HTMLDivElement | null>(null);
	const [attachmentMenuOpen, setAttachmentMenuOpen] = useState(false);
	const [isMultiline, setIsMultiline] = useState(false);

	useLayoutEffect(() => {
		const container = promptContainerRef.current;
		if (!container || !onHeightChange) return;

		const updateHeight = () => onHeightChange(container.offsetHeight);
		updateHeight();

		if (typeof ResizeObserver === 'undefined') return;
		const observer = new ResizeObserver(updateHeight);
		observer.observe(container);
		return () => observer.disconnect();
	}, [onHeightChange]);

	const canSend =
		Boolean(inputPrompt.trim() || attachments.length > 0) && !isGenerating;

	const syncTextareaLayout = useCallback(() => {
		const textarea = textareaRef.current;
		const layout = textarea?.parentElement;
		if (!textarea || !layout) return;

		const prevWidth = textarea.style.width;
		const prevPaddingLeft = textarea.style.paddingLeft;
		const prevPaddingRight = textarea.style.paddingRight;
		const prevOverflow = textarea.style.overflow;
		const prevTransition = textarea.style.transition;

		const styles = window.getComputedStyle(textarea);
		const lineHeight = Number.parseFloat(styles.lineHeight) || 20;
		const verticalPadding =
			(Number.parseFloat(styles.paddingTop) || 0) +
			(Number.parseFloat(styles.paddingBottom) || 0);
		const singleLineHeight = Math.round(lineHeight + verticalPadding);

		const leftWidth =
			leftControlsRef.current?.getBoundingClientRect().width ?? 32;
		const rightWidth =
			rightControlsRef.current?.getBoundingClientRect().width ?? 68;
		const inlineWidth = Math.max(
			layout.clientWidth - leftWidth - rightWidth,
			80,
		);

		textarea.style.transition = 'none';
		textarea.style.overflow = 'hidden';
		textarea.style.width = `${inlineWidth}px`;
		textarea.style.paddingLeft = '8px';
		textarea.style.paddingRight = '8px';
		textarea.style.height = '0px';

		const inlineScrollHeight = textarea.scrollHeight;
		const enterThreshold = singleLineHeight + 4;
		const exitThreshold = singleLineHeight + 1;
		const hasText = inputPrompt.length > 0;
		const shouldBeMultiline =
			inputPrompt.includes('\n') ||
			(hasText &&
				(isMultiline
					? inlineScrollHeight > exitThreshold
					: inlineScrollHeight > enterThreshold));

		textarea.style.width = prevWidth;
		textarea.style.paddingLeft = prevPaddingLeft;
		textarea.style.paddingRight = prevPaddingRight;
		textarea.style.height = '0px';

		const currentScrollHeight = textarea.scrollHeight;
		const nextHeight = hasText
			? Math.min(
					Math.max(currentScrollHeight, singleLineHeight),
					MAX_TEXTAREA_HEIGHT,
				)
			: singleLineHeight;

		textarea.style.height = `${nextHeight}px`;
		textarea.style.overflow = prevOverflow;
		void textarea.offsetHeight;
		textarea.style.transition = prevTransition;

		setIsMultiline((current) =>
			current === shouldBeMultiline ? current : shouldBeMultiline,
		);
	}, [inputPrompt, isMultiline]);

	useLayoutEffect(() => {
		syncTextareaLayout();
	}, [syncTextareaLayout]);

	useEffect(() => {
		const textarea = textareaRef.current;
		if (!textarea || typeof ResizeObserver === 'undefined') return;

		const observer = new ResizeObserver(() => syncTextareaLayout());
		if (textarea.parentElement) observer.observe(textarea.parentElement);
		return () => observer.disconnect();
	}, [syncTextareaLayout]);

	const handlePromptChange = (value: string) => {
		setInputPrompt(clampToWordLimit(value));
	};

	const handleFilesSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
		const files = Array.from(event.target.files ?? []);
		const acceptedFiles: File[] = [];
		const errors: string[] = [];

		for (const file of files) {
			const extension = file.name.includes('.')
				? file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
				: '';
			const supported =
				file.type === 'application/pdf' ||
				extension === '.pdf' ||
				file.type.startsWith('image/') ||
				ACCEPTED_TEXT_EXTENSIONS.has(extension);

			if (file.size > MAX_FILE_SIZE) {
				errors.push(`${file.name} exceeds the 10 MB per-file limit.`);
			} else if (!supported) {
				errors.push(`${file.name} is not a supported file type.`);
			} else {
				acceptedFiles.push(file);
			}
		}

		if (acceptedFiles.length) {
			onAttachmentsChange([...attachments, ...acceptedFiles]);
		}
		if (errors.length) toast.error(errors.join(' '));
		event.target.value = '';
	};

	const submitPrompt = () => {
		if (canSend) handleSendMessage();
	};

	return (
		<div
			ref={promptContainerRef}
			className="bg-transparent px-3 pt-1.5 pb-2.5 md:px-4 md:pb-3"
		>
			<div className="mx-auto max-w-3xl">
				<form
					onSubmit={(event) => {
						event.preventDefault();
						submitPrompt();
					}}
					className="relative flex flex-col rounded-3xl border border-border/80 bg-background/55 px-3 py-1.5 shadow-xl shadow-black/5 backdrop-blur-xl transition-colors duration-150 focus-within:border-indigo-500/60 focus-within:ring-1 focus-within:ring-indigo-500/40 dark:bg-zinc-900/55 dark:shadow-black/25"
				>
					{attachments.length > 0 && (
						<div className="order-0 mb-1.5 flex w-full flex-wrap gap-2 pt-0.5">
							{attachments.map((file, index) => {
								const isImage = file.type.startsWith('image/');
								return (
									<div
										key={`${file.name}-${file.lastModified}-${index}`}
										className="flex max-w-full min-w-0 items-center gap-2 rounded-2xl border border-border bg-muted/40 p-1.5 backdrop-blur-sm"
									>
										{isImage ? (
											<ImagePreview file={file} />
										) : (
											<div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
												<FileText className="h-6 w-6" />
											</div>
										)}
										<div className="min-w-0 pr-1">
											<p className="max-w-40 truncate text-xs font-medium text-foreground">
												{file.name}
											</p>
											<p className="text-[10px] text-muted-foreground">
												{file.type || 'File'} · {formatFileSize(file.size)}
											</p>
										</div>
										<button
											type="button"
											onClick={() =>
												onAttachmentsChange(
													attachments.filter(
														(_, fileIndex) => fileIndex !== index,
													),
												)
											}
											className="rounded-full p-1 text-muted-foreground transition hover:bg-background hover:text-foreground"
											aria-label={`Remove ${file.name}`}
											title={`Remove ${file.name}`}
										>
											<X className="h-3.5 w-3.5" />
										</button>
									</div>
								);
							})}
						</div>
					)}

					<div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-y-1.5">
						<textarea
							ref={textareaRef}
							value={inputPrompt}
							onChange={(event) => handlePromptChange(event.target.value)}
							onKeyDown={(event) => {
								if (event.key === 'Enter' && !event.shiftKey) {
									event.preventDefault();
									submitPrompt();
								}
							}}
							placeholder={`Ask ${selectedModel.name} anything...`}
							rows={1}
							className={`w-full min-w-0 resize-none overflow-y-auto bg-transparent py-2 text-sm leading-5 text-foreground outline-none transition-[height] duration-100 ease-out placeholder:text-sm placeholder:text-muted-foreground ${
								isMultiline
									? 'col-span-3 col-start-1 row-start-1 max-h-45 px-1'
									: 'col-span-1 col-start-2 row-start-1 min-h-9 max-h-45 px-2'
							}`}
						/>

						<div
							ref={leftControlsRef}
							className={`col-start-1 flex h-8 shrink-0 items-center sm:h-9 ${
								isMultiline ? 'row-start-2' : 'row-start-1'
							}`}
						>
							<Popover
								open={attachmentMenuOpen}
								onOpenChange={setAttachmentMenuOpen}
							>
								<PopoverTrigger
									type="button"
									disabled={isGenerating}
									className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 sm:h-9 sm:w-9 dark:hover:bg-zinc-800 dark:hover:text-white"
									title="Attach a file"
									aria-label="Attach a file"
								>
									<Plus
										className={`h-7 w-7 transition-transform duration-200 ${
											attachmentMenuOpen ? 'rotate-45' : 'rotate-0'
										}`}
									/>
								</PopoverTrigger>
								<PopoverContent
									side="top"
									align="start"
									className="w-44 rounded-2xl border border-border bg-card p-1 text-foreground shadow-xl dark:bg-zinc-900"
								>
									<button
										type="button"
										onClick={() => {
											setAttachmentMenuOpen(false);
											fileInputRef.current?.click();
										}}
										className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-sm transition hover:bg-muted dark:hover:bg-zinc-800"
									>
										<Paperclip className="h-4 w-4 shrink-0 text-muted-foreground" />
										<span>Upload File</span>
									</button>
								</PopoverContent>
							</Popover>
							<input
								ref={fileInputRef}
								type="file"
								multiple
								accept={FILE_PICKER_ACCEPT}
								onChange={handleFilesSelected}
								className="hidden"
								tabIndex={-1}
							/>
						</div>

						<div
							ref={rightControlsRef}
							className={`col-start-3 ml-auto flex h-8 shrink-0 items-center gap-1 sm:h-9 sm:gap-1.5 ${
								isMultiline ? 'row-start-2' : 'row-start-1'
							}`}
						>
							<Popover>
								<PopoverTrigger
									type="button"
									disabled={isGenerating}
									className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition outline-none hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 sm:h-9 sm:w-9 dark:hover:bg-zinc-800 dark:hover:text-white"
									title="Change AI Model"
									aria-label="Change AI Model"
								>
									<Sliders className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
								</PopoverTrigger>
								<PopoverContent
									side="top"
									align="end"
									className="w-72 rounded-2xl border border-border bg-card p-2 text-foreground shadow-2xl backdrop-blur-xl dark:bg-zinc-900 dark:text-zinc-100"
								>
									<div className="px-2 py-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
										Select Model
									</div>
									<div className="mt-1 space-y-1">
										{models.map((model) => (
											<button
												type="button"
												key={model.id}
												disabled={model.disabled}
												onClick={() => onSelectModel?.(model)}
												className={`flex w-full flex-col gap-1 rounded-xl p-2.5 text-left transition ${model.disabled ? 'cursor-not-allowed opacity-50' : ''} ${
													selectedModel.id === model.id
														? 'border border-indigo-500/30 bg-indigo-600/10'
														: 'border border-transparent hover:bg-muted dark:hover:bg-zinc-800/60'
												}`}
											>
												<div className="flex items-center justify-between">
													<span className="flex items-center gap-2 text-xs font-bold text-foreground dark:text-white">
														{model.name}
														{model.tier === 'Pro' && (
															<span className="rounded bg-indigo-500/10 px-1.5 py-0.5 text-[9px] text-indigo-500">
																{model.disabled ? 'PRO · UPGRADE' : 'PRO'}
															</span>
														)}
													</span>
													{selectedModel.id === model.id && (
														<CheckCircle2 className="h-4 w-4 text-indigo-400" />
													)}
												</div>
												<p className="text-[11px] leading-tight text-muted-foreground">
													{model.description}
												</p>
											</button>
										))}
									</div>
								</PopoverContent>
							</Popover>

							{isGenerating ? (
								<button
									type="button"
									onClick={() => handleStopGenerating?.()}
									className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-rose-600 text-white shadow-md shadow-rose-600/30 transition-all hover:bg-rose-500 active:scale-95 sm:h-9 sm:w-9"
									title="Stop response"
									aria-label="Stop response"
								>
									<Square className="h-3.5 w-3.5 fill-current sm:h-4 sm:w-4" />
								</button>
							) : (
								<button
									type="submit"
									disabled={!canSend}
									className={`flex h-8 w-8 items-center justify-center rounded-full transition-all sm:h-9 sm:w-9 ${
										canSend
											? 'cursor-pointer bg-linear-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30 hover:from-indigo-500 hover:to-violet-500 active:scale-95'
											: 'cursor-not-allowed bg-muted text-muted-foreground dark:bg-zinc-800/50'
									}`}
									title="Send Message"
									aria-label="Send Message"
								>
									<Send className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
								</button>
							)}
						</div>
					</div>
				</form>

				<div className="mt-2.5 flex justify-center">
					<p className="text-[8px] leading-none text-zinc-600 sm:text-[10px] dark:text-zinc-400">
						Lumina is AI and can make mistakes. Check important info.
					</p>
				</div>
			</div>
		</div>
	);
}
