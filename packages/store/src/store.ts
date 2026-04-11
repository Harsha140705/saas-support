import { configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';

import { authReducer } from './slices/authSlice';
import { uiReducer } from './slices/uiSlice';
import { notificationsReducer } from './slices/notificationsSlice';
import { ticketsApi } from './api/ticketsApi';
import { notificationsApi } from './api/notificationsApi';
import { analyticsApi } from './api/analyticsApi';
import { adminApi } from './api/adminApi';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    ui: uiReducer,
    notifications: notificationsReducer,
    [ticketsApi.reducerPath]: ticketsApi.reducer,
    [notificationsApi.reducerPath]: notificationsApi.reducer,
    [analyticsApi.reducerPath]: analyticsApi.reducer,
    [adminApi.reducerPath]: adminApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // RTK Query middleware is not always serializable
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
      },
    })
      .concat(ticketsApi.middleware)
      .concat(notificationsApi.middleware)
      .concat(analyticsApi.middleware)
      .concat(adminApi.middleware),
  devTools: import.meta.env.MODE !== 'production',
});

// Required for refetchOnFocus/refetchOnReconnect behaviors
setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
