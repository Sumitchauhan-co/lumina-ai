'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { BillingStatusResponse } from '@/components/dashboard/types';
import { useAuthStore } from '@/store/store';
import api from '@/utils/api';

export function useDashboardBilling({ autoLoad = true }: { autoLoad?: boolean } = {}) {
	const setSubscriptionDetails = useAuthStore((state) => state.setSubscriptionDetails);
	const [billingStatus, setBillingStatus] = useState<BillingStatusResponse | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	const refreshBilling = useCallback(async () => {
		try {
			const response = await api.get<BillingStatusResponse>('/api/billing/status');
			const status = response.data.data ?? response.data;
			setBillingStatus(status);
			if (status.planType && status.passStatus) {
				setSubscriptionDetails({
					planType: status.planType,
					passStatus: status.passStatus,
					passExpiryDate: status.passExpiryDate,
					monthlyTokenAllowance: status.quota?.monthlyTokenAllowance,
					tokensUsedThisMonth: status.quota?.tokensUsedThisMonth,
				});
			}
			return status;
		} catch (requestError) {
			const message =
				requestError instanceof Error
					? requestError.message
					: 'Failed to load billing details.';
			if (autoLoad) toast.error(message);
			return null;
		} finally {
			setIsLoading(false);
		}
	}, [autoLoad, setSubscriptionDetails]);

	useEffect(() => {
		if (!autoLoad) return;

		const timeoutId = window.setTimeout(() => {
			void refreshBilling();
		}, 0);

		return () => window.clearTimeout(timeoutId);
	}, [autoLoad, refreshBilling]);

	return { billingStatus, isLoading, refreshBilling };
}
