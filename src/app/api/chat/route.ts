import {
	createChatCompletionStream,
	estimateTextTokens,
	extractOpenRouterUsage,
} from '@/integration/openrouter/openrouter';
import {
	deriveInitialConversationTitle,
	finalizeAssistantCompletion,
	prepareChatCompletion,
	setInitialConversationTitleIfDefault,
} from '@/features/chat/services/chat.service';
import { dispatchPushNotification } from '@/features/notifications/services/notification.service';
import { sendMessageSchema } from '@/features/chat/models/chat.model';
import ApiError, { handleApiError } from '@/utils/apiError';
import { validateBody } from '@/utils/validate';
import { authenticate } from '@/utils/authenticate';
import { NextResponse, type NextRequest } from 'next/server';

const eventBytes = (encoder: TextEncoder, event: string, data: unknown) =>
	encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

export const POST = authenticate(async (request: NextRequest, { user }) => {
	return validateBody(sendMessageSchema)(request, async (input) => {
		const abortController = new AbortController();
		const abortRequest = () => abortController.abort(request.signal.reason);
		if (request.signal.aborted) {
			abortRequest();
		} else {
			request.signal.addEventListener('abort', abortRequest, { once: true });
		}
		let ownsAbortListener = false;

		try {
			if (!process.env.OPENROUTER_API_KEY) {
				throw ApiError.internal('OpenRouter is not configured');
			}

			const prepared = await prepareChatCompletion(user.id, input);
			const providerStream = await createChatCompletionStream({
				model: prepared.model,
				messages: prepared.messages,
				maxCompletionTokens: prepared.maxCompletionTokens,
				hasPdfAttachment: Boolean(
					input.attachments?.some((attachment) => attachment.type === 'pdf'),
				),
				signal: abortController.signal,
			});

			const encoder = new TextEncoder();
			let cancelled = false;
			const stream = new ReadableStream<Uint8Array>({
				start(controller) {
					const run = async () => {
						let assistantContent = '';
						let providerUsage: ReturnType<typeof extractOpenRouterUsage>;
						let streamError: unknown;

						try {
							controller.enqueue(
								eventBytes(encoder, 'meta', {
									conversationId: prepared.conversationId,
									model: prepared.model,
									quota: prepared.quota,
								}),
							);

							for await (const chunk of providerStream) {
								const usage = extractOpenRouterUsage(chunk);
								if (usage) providerUsage = usage;
								if (chunk.error) throw new Error(chunk.error.message);

								const content = chunk.choices[0]?.delta.content;
								if (typeof content === 'string' && content.length > 0) {
									assistantContent += content;
									controller.enqueue(
										eventBytes(encoder, 'delta', { content }),
									);
								}
							}
						} catch (error) {
							streamError = error;
							if (!cancelled && !abortController.signal.aborted) {
								console.error(
									'OpenRouter chat stream failed:',
									error instanceof Error ? error.message : 'Unknown stream error',
								);
							}
						}

						if (cancelled || abortController.signal.aborted) return;

						const estimatedCompletionTokens =
							estimateTextTokens(assistantContent);
						const usage = providerUsage ?? {
							promptTokens: prepared.promptBudget,
							completionTokens: estimatedCompletionTokens,
							totalTokens: prepared.promptBudget + estimatedCompletionTokens,
						};
						let finalized: Awaited<
							ReturnType<typeof finalizeAssistantCompletion>
						>;

						try {
							finalized = await finalizeAssistantCompletion(user.id, {
								conversationId: prepared.conversationId,
								content: assistantContent,
								model: prepared.model,
								...usage,
								metadata:
									streamError || !assistantContent.trim()
										? { incomplete: true }
										: undefined,
							});
						} catch (error) {
							if (!cancelled && !abortController.signal.aborted) {
								controller.enqueue(
									eventBytes(encoder, 'error', {
										message:
											error instanceof Error
												? error.message
												: 'The chat response could not be saved.',
										errors: error instanceof ApiError ? error.data : null,
									}),
								);
								controller.close();
							}
							return;
						} finally {
							request.signal.removeEventListener('abort', abortRequest);
						}

						if (cancelled || abortController.signal.aborted) return;

						if (streamError || !assistantContent.trim()) {
							if (!cancelled && !abortController.signal.aborted) {
								controller.enqueue(
									eventBytes(encoder, 'error', {
										message:
											streamError instanceof Error
												? streamError.message
												: 'OpenRouter completed without an assistant response',
										errors:
											streamError instanceof ApiError
												? streamError.data
												: null,
										usage,
										quota: finalized.quota,
									}),
								);
								controller.close();
							}
							return;
						}

						if (prepared.shouldGenerateTitle) {
							const attachmentNames =
								input.attachments
									?.map((attachment) => attachment.filename)
									.filter(Boolean)
									.join(' ') ?? '';
							const title = deriveInitialConversationTitle(
								input.content || attachmentNames,
							);
							try {
								const savedTitle =
									await setInitialConversationTitleIfDefault(
										user.id,
										prepared.conversationId,
										title,
									);
								if (
									savedTitle &&
									!cancelled &&
									!abortController.signal.aborted
								) {
									controller.enqueue(
										eventBytes(encoder, 'title', {
											conversationId: prepared.conversationId,
											title: savedTitle,
										}),
									);
								}
							} catch (titleError) {
								console.error(
									'Could not set the initial conversation title:',
									titleError instanceof Error
										? titleError.message
										: 'Unknown title update error',
								);
							}
						}

						if (cancelled || abortController.signal.aborted) return;

						try {
							await dispatchPushNotification({
								userId: user.id,
								conversationId: prepared.conversationId,
								title: 'Lumina AI response ready',
								body: 'Your response is ready. Click to return to the conversation.',
							});
						} catch (notificationError) {
							console.error(
								'Could not dispatch the chat completion notification:',
								notificationError instanceof Error
									? notificationError.message
									: 'Unknown notification error',
							);
						}

						if (!cancelled && !abortController.signal.aborted) {
							controller.enqueue(
								eventBytes(encoder, 'done', {
									usage,
									quota: finalized.quota,
								}),
							);
							controller.close();
						}
					};

					void run().finally(() => {
						request.signal.removeEventListener('abort', abortRequest);
					});
				},
				cancel(reason) {
					cancelled = true;
					abortController.abort(
						reason instanceof Error ? reason : undefined,
					);
				},
			});
			ownsAbortListener = true;

			return new NextResponse(stream, {
				headers: {
					'Content-Type': 'text/event-stream; charset=utf-8',
					'Cache-Control': 'no-cache, no-transform',
					Connection: 'keep-alive',
				},
			});
		} catch (error) {
			if (error instanceof ApiError) return handleApiError(error);
			return handleApiError(
				new ApiError(502, 'OpenRouter request failed', {
					message: error instanceof Error ? error.message : 'Unknown provider error',
				}),
			);
		} finally {
			if (!ownsAbortListener) {
				request.signal.removeEventListener('abort', abortRequest);
			}
		}
	});
});
