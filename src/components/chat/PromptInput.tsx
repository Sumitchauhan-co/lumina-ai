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
import React, { useCallback, useEffect, useRef, useState } from 'react';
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
const MAX_TEXTAREA_HEIGHT = 160;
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

const clampToWordLimit = (value: string, maxWords: number = MAX_WORDS) => {
	const matches = [...value.matchAll(/\S+/gu)];
	if (matches.length <= maxWords) return value;
	const lastAllowedMatch = matches[maxWords - 1];
	const cutoffIndex =
		(lastAllowedMatch.index ?? 0) + lastAllowedMatch[0].length;
	return value.slice(0, cutoffIndex);
};

function ImagePreview({ file }: { file: File }) {
	const [previewUrl, setPreviewUrl] = useState<string | null>(null);

	useEffect(() => {
		const url = URL.createObjectURL(file);
		setPreviewUrl(url);
		return () => URL.revokeObjectURL(url);
	}, [file]);

	return previewUrl ? (
		<Image
			src={previewUrl}
			alt=""
			className="h-12 w-12 shrink-0 rounded-lg object-cover"
		/>
	) : null;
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
	models = DEFAULT_MODELS,
	onSelectModel,
}: PromptProps) {
	const fileInputRef = useRef<HTMLInputElement | null>(null);
	const textareaRef = useRef<HTMLTextAreaElement | null>(null);
	const [fileError, setFileError] = useState<string | null>(null);
	const [attachmentMenuOpen, setAttachmentMenuOpen] = useState(false);

	const canSend =
		Boolean(inputPrompt.trim() || attachments.length > 0) && !isGenerating;

	const resizeTextarea = useCallback(() => {
		const textarea = textareaRef.current;
		if (!textarea) return;
		textarea.style.height = 'auto';
		textarea.style.height = `${Math.min(textarea.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
	}, []);

	useEffect(() => {
		resizeTextarea();
	}, [inputPrompt, resizeTextarea]);

	const handlePromptChange = (value: string) => {
		setInputPrompt(clampToWordLimit(value, MAX_WORDS));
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
		setFileError(errors.length ? errors.join(' ') : null);
		event.target.value = '';
	};

	return (
		<div className="shrink-0 border-t border-border/80 bg-background/90 p-3 backdrop-blur-xl md:p-4">
			<div className="mx-auto max-w-3xl">
				<form
					onSubmit={(e) => {
						e.preventDefault();
						if (!isGenerating && canSend) {
							handleSendMessage();
						}
					}}
					className="relative flex flex-col gap-2 rounded-2xl border border-border bg-card p-2.5 shadow-xl transition-all focus-within:border-indigo-500/60 focus-within:ring-1 focus-within:ring-indigo-500/40 dark:bg-zinc-900"
				>
					{attachments.length > 0 && (
						<div className="flex w-full flex-wrap gap-2">
							{attachments.map((file, index) => {
								const isImage = file.type.startsWith('image/');
								return (
									<div
										key={`${file.name}-${file.lastModified}-${index}`}
										className="flex max-w-full min-w-0 items-center gap-2 rounded-xl border border-border bg-muted/50 p-1.5 dark:bg-zinc-800/60"
									>
										{isImage ? (
											<ImagePreview file={file} />
										) : (
											<div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-500">
												<FileText className="h-5 w-5" />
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
											className="rounded-md p-1 text-muted-foreground transition hover:bg-background hover:text-foreground"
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

					<div className="flex w-full items-end gap-2">
						<Popover
							open={attachmentMenuOpen}
							onOpenChange={(open) => setAttachmentMenuOpen(open)}
						>
							<PopoverTrigger
								disabled={isGenerating}
								className="mb-0.5 shrink-0 cursor-pointer rounded-xl p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-zinc-800 dark:hover:text-white"
								title="Attach a file"
								aria-label="Attach a file"
							>
								<Plus
									className={`h-5 w-5 transition-transform duration-200 ${
										attachmentMenuOpen ? 'rotate-45' : 'rotate-0'
									}`}
								/>
							</PopoverTrigger>
							<PopoverContent
								side="top"
								align="start"
								className="w-44 rounded-xl border border-border bg-card p-1 text-foreground shadow-xl dark:bg-zinc-900"
							>
								<button
									type="button"
									onClick={() => {
										setAttachmentMenuOpen(false);
										fileInputRef.current?.click();
									}}
									className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition hover:bg-muted dark:hover:bg-zinc-800"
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

						<textarea
							ref={textareaRef}
							value={inputPrompt}
							onChange={(e) => handlePromptChange(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === 'Enter' && !e.shiftKey) {
									e.preventDefault();
									if (!isGenerating && canSend) {
										handleSendMessage();
									}
								}
							}}
							placeholder={`Ask ${selectedModel.name} anything...`}
							rows={1}
							className="max-h-40 w-full resize-none overflow-y-auto bg-transparent py-1.5 text-sm text-foreground outline-none placeholder:text-muted-foreground sm:text-base dark:text-zinc-100"
						/>

						<div className="mb-0.5 flex shrink-0 items-center gap-1.5">
							{/* shadcn Popover Component (Dismisses on outside click automatically) */}
							<Popover>
								<PopoverTrigger
									disabled={isGenerating}
									className="flex cursor-pointer items-center justify-center rounded-xl p-2 text-muted-foreground transition outline-none hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-zinc-800 dark:hover:text-white"
									title="Change AI Model"
								>
									<Sliders className="h-4 w-4" />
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
												onClick={() => {
													if (onSelectModel) {
														onSelectModel(model);
													}
												}}
												className={`flex w-full flex-col gap-1 rounded-xl p-2.5 text-left transition ${model.disabled ? 'cursor-not-allowed opacity-50' : ''} ${
													selectedModel.id === model.id
														? 'border border-indigo-500/30 bg-indigo-600/10'
														: 'border border-transparent hover:bg-muted dark:hover:bg-zinc-800/60'
												} `}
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

							{/* Send / Stop Response Button */}
							{isGenerating ? (
								<button
									type="button"
									onClick={() => handleStopGenerating?.()}
									className="flex cursor-pointer items-center justify-center rounded-xl bg-rose-600 p-2 text-white shadow-md shadow-rose-600/30 transition-all hover:bg-rose-500 active:scale-95"
									title="Stop response"
									aria-label="Stop response"
								>
									<Square className="h-4 w-4 fill-current" />
								</button>
							) : (
								<button
									type="submit"
									disabled={!canSend}
									className={`flex items-center justify-center rounded-xl p-2 transition-all ${
										canSend
											? 'cursor-pointer bg-linear-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30 hover:from-indigo-500 hover:to-violet-500 active:scale-95'
											: 'cursor-not-allowed bg-muted text-muted-foreground dark:bg-zinc-800/50'
									} `}
									title="Send Message"
									aria-label="Send Message"
								>
									<Send className="h-4 w-4" />
								</button>
							)}
						</div>
					</div>
				</form>

				{fileError && (
					<p
						role="alert"
						className="mt-2 text-xs text-destructive"
					>
						{fileError}
					</p>
				)}
				<div className="mt-2 flex justify-center gap-4 text-[10px]">
					<p className="text-muted-foreground">
						Lumina is AI and can make mistakes. Check important info.
					</p>
				</div>
			</div>
		</div>
	);
}
