'use client';

import { code } from '@streamdown/code';
import { Check, Copy } from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { defaultComponents, Streamdown } from 'streamdown';
import { CodeRunnerDrawer } from './CodeRunnerDrawer';
import { getCodeText } from '@/utils/sandbox-runner';
import type { ChatMessage } from './UserMessageItem';

interface AssistantMessageItemProps {
	message: ChatMessage;
	isMessageStreaming: boolean;
	fallbackModelId: string;
}

export function AssistantMessageItem({
	message,
	isMessageStreaming,
	fallbackModelId,
}: AssistantMessageItemProps) {
	const [copied, setCopied] = useState(false);

	const handleCopy = async () => {
		try {
			await navigator.clipboard.writeText(message.content);
			setCopied(true);
			toast.success('Message copied to clipboard');
			setTimeout(() => setCopied(false), 2000);
		} catch {
			toast.error('Unable to copy message');
		}
	};

	return (
		<div className="flex flex-col space-y-3 text-sm leading-relaxed text-foreground sm:text-base dark:text-zinc-200">
			<div className="pointer-events-auto min-w-0">
				<Streamdown
					plugins={{ code }}
					isAnimating={isMessageStreaming}
					controls={{
						code: {
							copy: {
								onCopy: () => toast.success('Code copied to clipboard'),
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
							const codeBlock = React.Children.toArray(children).find((child) =>
								React.isValidElement(child),
							);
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
										codeText={getCodeText(codeBlock.props.children)}
										isStreaming={isMessageStreaming}
									/>
								</div>
							);
						},
					}}
				>
					{message.content}
				</Streamdown>
			</div>

			<div className="flex items-center justify-between border-border/80 pt-1 text-xs text-muted-foreground">
				<button
					type="button"
					onClick={() => void handleCopy()}
					className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
					title="Copy AI Message"
				>
					{copied ? (
						<>
							<Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
							<span className="text-foreground dark:text-zinc-200">Copied</span>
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
						{message.model || fallbackModelId}
					</span>
					<span>{message.timestamp}</span>
				</div>
			</div>
		</div>
	);
}
