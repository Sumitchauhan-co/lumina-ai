import { useMutation } from '@tanstack/react-query';
import type {
	CheckoutSessionResponse,
	RazorpayCheckoutSuccessResponse,
} from '@/components/dashboard/types';
import api from '@/utils/api';

type CheckoutResponsePayload = CheckoutSessionResponse & {
	data?: CheckoutSessionResponse;
};

export function useCreateBillingCheckout() {
	return useMutation({
		mutationFn: async (input: {
			planType: 'pro';
			customerNotify: boolean;
		}) => {
			const response = await api.post<CheckoutResponsePayload>(
				'/api/billing/checkout',
				input,
			);
			return response.data;
		},
	});
}

export function useVerifyBillingPayment() {
	return useMutation({
		mutationFn: async (payment: RazorpayCheckoutSuccessResponse) => {
			const response = await api.post<unknown>(
				'/api/billing/verify',
				payment,
			);
			return response.data;
		},
	});
}

export function useCancelBillingSubscription() {
	return useMutation({
		mutationFn: async (input: {
			subscriptionId: string;
			cancelAtCycleEnd: boolean;
		}) => {
			await api.post('/api/billing/cancel', input);
		},
	});
}
