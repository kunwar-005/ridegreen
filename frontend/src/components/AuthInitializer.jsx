import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { fetchUserProfile } from "../store/thunks/authThunks";
import tokenRefreshService from "../services/tokenRefreshService";

const AuthInitializer = ({ children }) => {
  const dispatch = useAppDispatch();
  const { token, isAuthenticated, user } = useAppSelector((state) => state.auth);

  useEffect(() => {
    // If user is authenticated but user data is incomplete, fetch full profile
    if (isAuthenticated && token && (!user || !user.email)) {
      dispatch(fetchUserProfile());
    }

    // Start/stop token refresh service based on authentication status
    if (isAuthenticated && token) {
      tokenRefreshService.startTokenCheck();
    } else {
      tokenRefreshService.stopTokenCheck();
    }

    // Cleanup on unmount
    return () => {
      tokenRefreshService.stopTokenCheck();
    };
  }, [isAuthenticated, token, user, dispatch]);

  return <>{children}</>;
};

export default AuthInitializer;

