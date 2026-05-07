import { useEffect } from "react";
import { useAppSelector } from "../store/hooks";
import websocketService from "../services/websocketService";

const WebSocketProvider = ({ children }) => {
  const { token, isAuthenticated } = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (isAuthenticated && token) {
      // Connect WebSocket when user is authenticated
      websocketService.connect(token);
    } else {
      // Disconnect if user logs out
      websocketService.disconnect();
    }

    // Cleanup on unmount
    return () => {
      if (!isAuthenticated) {
        websocketService.disconnect();
      }
    };
  }, [isAuthenticated, token]);

  return <>{children}</>;
};

export default WebSocketProvider;

