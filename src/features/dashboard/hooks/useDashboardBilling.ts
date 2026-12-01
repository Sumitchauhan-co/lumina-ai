'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { BillingStatusResponse } from '@/components/dashboard/types';
import { useAuthStore } from '@/store/store';
import api from '@/utils/api';

interface UseDashboardBillingOptions {
	autoLoad?: boolean;
}

export function useDashboardBilling({
	autoLoad = true,
}: UseDashboardBillingOptions = {}) {
	const setSubscriptionDetails = useAuthStore(
		(state) => state.setSubscriptionDetails,
	);
	const [billingStatus, setBillingStatus] =
		useState<BillingStatusResponse | null>(null);
	const [isLoading, setIsLoading] = useState(autoLoad);

	const refreshBilling = useCallback(
		async (options?: { showErrorToast?: boolean }) => {
			const shouldToast = options?.showErrorToast ?? !autoLoad;
			setIsLoading(true);
			try {
				const response = await api.get<BillingStatusResponse>(
					'/api/billing/status',
				);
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
				const statusCode = (
					requestError as { response?: { status?: number } } | undefined
				)?.response?.status;
				const message =
					requestError instanceof Error
						? requestError.message
						: 'Failed to load billing details.';

				if (shouldToast && statusCode !== 401) {
					toast.error(message);
				}
				return null;
			} finally {
				setIsLoading(false);
			}
		},
		[autoLoad, setSubscriptionDetails],
	);

	useEffect(() => {
		if (!autoLoad) return;
		let active = true;

		void (async () => {
			await refreshBilling({ showErrorToast: false });
			if (!active) return;
		})();

		return () => {
			active = false;
		};
	}, [autoLoad, refreshBilling]);

	return { billingStatus, isLoading, refreshBilling };
}
