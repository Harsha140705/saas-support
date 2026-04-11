// Store
export { store } from './store';
export type { RootState, AppDispatch } from './store';

// Slices
export { authReducer, setCredentials, updateUser, updateAccessToken, setMfaPending, clearMfaPending, setLoading, logout } from './slices/authSlice';
export type { AuthState } from './slices/authSlice';

export { uiReducer, setTheme, setResolvedTheme, toggleSidebar, setSidebarCollapsed, addToast, removeToast, clearToasts, openCommandPalette, closeCommandPalette, toggleCommandPalette, setGlobalSearch } from './slices/uiSlice';
export type { UiState, ThemeMode } from './slices/uiSlice';

export { notificationsReducer, setUnreadCount, incrementUnreadCount, decrementUnreadCount, clearUnreadCount, openDrawer, closeDrawer, toggleDrawer, prependNotification, markLocalRead, markAllLocalRead, setRecentNotifications } from './slices/notificationsSlice';
export type { NotificationsState } from './slices/notificationsSlice';

// RTK Query APIs
export { ticketsApi, useGetTicketsQuery, useGetTicketQuery, useCreateTicketMutation, useUpdateTicketMutation, useDeleteTicketMutation, useBulkUpdateTicketsMutation, useAssignTicketMutation, useChangeTicketStatusMutation, useSnoozeTicketMutation, useMergeTicketsMutation, useGetCommentsQuery, useAddCommentMutation, useUpdateCommentMutation, useDeleteCommentMutation, useGetAttachmentUploadUrlMutation, useConfirmAttachmentMutation, useDeleteAttachmentMutation, useSearchTicketsQuery, useLazySearchTicketsQuery } from './api/ticketsApi';

export { notificationsApi, useGetNotificationsQuery, useGetNotificationSummaryQuery, useMarkNotificationReadMutation, useMarkAllReadMutation, useClearReadNotificationsMutation, useGetNotificationPreferencesQuery, useUpdateNotificationPreferencesMutation } from './api/notificationsApi';

export { analyticsApi, useGetAnalyticsSummaryQuery, useGetTicketVolumeQuery, useGetOpenVsResolvedQuery, useGetResponseTimeQuery, useGetMtrQuery, useGetSlaComplianceQuery, useGetCsatTrendQuery, useGetCategoryBreakdownQuery, useGetPeakHoursQuery, useGetAgentPerformanceQuery, useStartExportJobMutation, useGetExportJobStatusQuery, useLazyGetExportJobStatusQuery } from './api/analyticsApi';
export type { AnalyticsSummary, TicketVolumeDataPoint, AgentPerformanceRow, SlaComplianceData, DateRangeParams, ExportJobResponse } from './api/analyticsApi';

export { adminApi, useGetUsersQuery, useInviteUserMutation, useUpdateUserMutation, useDeactivateUserMutation, useGetTeamsQuery, useCreateTeamMutation, useUpdateTeamMutation, useDeleteTeamMutation, useAddTeamMemberMutation, useRemoveTeamMemberMutation, useGetSlaPoliciesQuery, useCreateSlaPolicyMutation, useUpdateSlaPolicyMutation, useDeleteSlaPolicyMutation, useGetTenantSettingsQuery, useUpdateTenantSettingsMutation, useGetWebhooksQuery, useCreateWebhookMutation, useUpdateWebhookMutation, useDeleteWebhookMutation, useGetWebhookDeliveriesQuery, useRetryWebhookDeliveryMutation } from './api/adminApi';
export type { WebhookEndpoint, WebhookDelivery, InviteUserInput, UpdateUserInput } from './api/adminApi';
