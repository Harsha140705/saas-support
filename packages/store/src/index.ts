// Store
export { store } from './store';
export type { RootState, AppDispatch } from './store';

// Slices
export {
  authReducer,
  setCredentials,
  updateUser,
  updateAccessToken,
  setMfaPending,
  clearMfaPending,
  setLoading,
  logout,
} from './slices/authSlice';
export type { AuthState } from './slices/authSlice';

export {
  uiReducer,
  setTheme,
  setResolvedTheme,
  toggleSidebar,
  setSidebarCollapsed,
  addToast,
  removeToast,
  clearToasts,
  openCommandPalette,
  closeCommandPalette,
  toggleCommandPalette,
  setGlobalSearch,
} from './slices/uiSlice';
export type { UiState, ThemeMode } from './slices/uiSlice';

export {
  notificationsReducer,
  setUnreadCount,
  incrementUnreadCount,
  decrementUnreadCount,
  clearUnreadCount,
  openDrawer,
  closeDrawer,
  toggleDrawer,
  prependNotification,
  markLocalRead,
  markAllLocalRead,
  setRecentNotifications,
} from './slices/notificationsSlice';
export type { NotificationsState } from './slices/notificationsSlice';

// RTK Query — tickets
export {
  ticketsApi,
  useListTicketsQuery,
  useGetTicketsQuery,
  useGetTicketQuery,
  useCreateTicketMutation,
  useUpdateTicketMutation,
  useChangeStatusMutation,
  useAssignTicketMutation,
  useDeleteTicketMutation,
  useBulkActionMutation,
  useGetCommentsQuery,
  useAddCommentMutation,
  useGetPresignedUrlMutation,
  useConfirmAttachmentMutation,
  useGetTicketEventsQuery,
} from './api/ticketsApi';
export type {
  ListTicketsParams,
  CreateTicketPayload,
  UpdateTicketPayload,
  AddCommentPayload,
} from './api/ticketsApi';

// RTK Query — notifications
export {
  notificationsApi,
  useListNotificationsQuery,
  useMarkReadMutation,
  useMarkAllReadMutation,
  useDeleteNotificationMutation,
} from './api/notificationsApi';
export type { Notification, NotifListResponse } from './api/notificationsApi';

// RTK Query — analytics
export {
  analyticsApi,
  useGetSummaryQuery,
  useGetVolumeQuery,
  useGetResponseTimeQuery,
  useGetMtrQuery,
  useGetSlaComplianceQuery,
  useGetCsatQuery,
  useGetCategoriesQuery,
  useGetPeakHoursQuery,
  useGetAgentPerfQuery,
} from './api/analyticsApi';
export type {
  Summary,
  VolumeSeries,
  ResponseSeries,
  MtrSeries,
  SlaCompliance,
  CsatSeries,
  CategoryItem,
  PeakHour,
  AgentPerf,
} from './api/analyticsApi';

// RTK Query — admin
export {
  adminApi,
  useListUsersQuery,
  useInviteUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
  useListTeamsQuery,
  useCreateTeamMutation,
  useUpdateTeamMutation,
  useDeleteTeamMutation,
  useListSlaQuery,
  useCreateSlaMutation,
  useUpdateSlaMutation,
  useDeleteSlaMutation,
  useListWebhooksQuery,
  useCreateWebhookMutation,
  useToggleWebhookMutation,
  useDeleteWebhookMutation,
  useTestWebhookMutation,
  useListAuditQuery,
  useGetTenantQuery,
  useUpdateTenantMutation,
  useGetSubscriptionQuery,
  useCreateCheckoutSessionMutation,
  useCreatePortalSessionMutation,
  useListBlocksQuery,
  useCreateBlockMutation,
  useBulkCreateBlocksMutation,
  useUpdateBlockMutation,
  useDeleteBlockMutation,
  WEBHOOK_EVENTS,
} from './api/adminApi';
export type {
  User,
  Team,
  SlaPolicy,
  WebhookEndpoint,
  AuditEvent,
  TenantSettings,
  SubscriptionInfo,
  Block,
} from './api/adminApi';
