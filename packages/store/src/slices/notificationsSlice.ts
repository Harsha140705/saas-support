import { createSlice } from '@reduxjs/toolkit';

import type { PayloadAction } from '@reduxjs/toolkit';
import type { Notification } from '@support/types';

export interface NotificationsState {
  unreadCount: number;
  drawerOpen: boolean;
  recentNotifications: Notification[];
}

const initialState: NotificationsState = {
  unreadCount: 0,
  drawerOpen: false,
  recentNotifications: [],
};

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    setUnreadCount: (state, action: PayloadAction<number>) => {
      state.unreadCount = Math.max(0, action.payload);
    },
    incrementUnreadCount: (state) => {
      state.unreadCount += 1;
    },
    decrementUnreadCount: (state) => {
      state.unreadCount = Math.max(0, state.unreadCount - 1);
    },
    clearUnreadCount: (state) => {
      state.unreadCount = 0;
    },
    openDrawer: (state) => {
      state.drawerOpen = true;
    },
    closeDrawer: (state) => {
      state.drawerOpen = false;
    },
    toggleDrawer: (state) => {
      state.drawerOpen = !state.drawerOpen;
    },
    prependNotification: (state, action: PayloadAction<Notification>) => {
      // Add new notification to the front, limit to 20 in memory
      state.recentNotifications = [action.payload, ...state.recentNotifications].slice(0, 20);
    },
    markLocalRead: (state, action: PayloadAction<string>) => {
      const notification = state.recentNotifications.find((n) => n.id === action.payload);
      if (notification && !notification.isRead) {
        notification.isRead = true;
        notification.readAt = new Date().toISOString();
        state.unreadCount = Math.max(0, state.unreadCount - 1);
      }
    },
    markAllLocalRead: (state) => {
      state.recentNotifications.forEach((n) => {
        n.isRead = true;
        n.readAt = new Date().toISOString();
      });
      state.unreadCount = 0;
    },
    setRecentNotifications: (state, action: PayloadAction<Notification[]>) => {
      state.recentNotifications = action.payload;
    },
  },
});

export const {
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
} = notificationsSlice.actions;

export const notificationsReducer = notificationsSlice.reducer;
