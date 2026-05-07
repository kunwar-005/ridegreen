import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import ridesReducer from "./slices/ridesSlice";
import notificationsReducer from "./slices/notificationsSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    rides: ridesReducer,
    notifications: notificationsReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ["notifications/addNotification"],
        ignoredPaths: ["notifications.notifications"],
      },
    }),
});

