import { io } from "socket.io-client";
import { store } from "../store/store";
import {
  setConnected,
  setConnectionError,
  addNotification,
} from "../store/slices/notificationsSlice";
import { updateRide, addRide, removeRide } from "../store/slices/ridesSlice";

class WebSocketService {
  constructor() {
    this.socket = null;
    this.isConnecting = false;
  }

  connect(token) {
    if (this.socket?.connected || this.isConnecting) {
      return;
    }

    this.isConnecting = true;
    let serverUrl = import.meta.env.VITE_APP_WS_URL;

    if (!serverUrl) {
      serverUrl =
        import.meta.env.VITE_APP_API_BASEURL || "http://localhost:5000";
    }

    this.socket = io(serverUrl, {
      auth: {
        token,
      },
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    this.setupEventHandlers();
  }

  setupEventHandlers() {
    if (!this.socket) return;

    // Connection events
    this.socket.on("connect", () => {
      this.isConnecting = false;
      store.dispatch(setConnected(true));
      store.dispatch(setConnectionError(null));
    });

    this.socket.on("disconnect", (reason) => {
      store.dispatch(setConnected(false));
    });

    this.socket.on("connect_error", (error) => {
      this.isConnecting = false;
      store.dispatch(setConnectionError(error.message || "Connection failed"));
      store.dispatch(setConnected(false));
    });

    // Ride-related notifications
    this.socket.on("ride:created", (data) => {
      store.dispatch(
        addNotification({
          type: "ride_created",
          title: "New Ride Available",
          message: `A new ride from ${data.ride?.route?.originName} to ${data.ride?.route?.destinationName} is available`,
          rideId: data.ride?._id,
          data: data.ride,
        })
      );
      // Optionally add to available rides
      if (data.ride) {
        store.dispatch(addRide(data.ride));
      }
    });

    this.socket.on("ride:updated", (data) => {
      store.dispatch(
        addNotification({
          type: "ride_updated",
          title: "Ride Updated",
          message: `Ride from ${data.ride?.route?.originName} to ${data.ride?.route?.destinationName} has been updated`,
          rideId: data.ride?._id,
          data: data.ride,
        })
      );
      if (data.ride?._id) {
        store.dispatch(
          updateRide({
            rideId: data.ride._id,
            updates: data.ride,
          })
        );
      }
    });

    this.socket.on("ride:cancelled", (data) => {
      store.dispatch(
        addNotification({
          type: "ride_cancelled",
          title: "Ride Cancelled",
          message: `Ride from ${data.ride?.route?.originName} to ${data.ride?.route?.destinationName} has been cancelled`,
          rideId: data.ride?._id,
          data: data.ride,
        })
      );
      if (data.ride?._id) {
        store.dispatch(removeRide(data.ride._id));
      }
    });

    this.socket.on("ride:booked", (data) => {
      store.dispatch(
        addNotification({
          type: "ride_booked",
          title: "Ride Booked",
          message: data.isOwner
            ? `Someone booked your ride from ${data.ride?.route?.originName} to ${data.ride?.route?.destinationName}`
            : `You successfully booked a ride from ${data.ride?.route?.originName} to ${data.ride?.route?.destinationName}`,
          rideId: data.ride?._id,
          bookingId: data.booking?._id,
          data: data,
        })
      );

      if (data.ride?._id) {
        store.dispatch(
          updateRide({
            rideId: data.ride._id,
            updates: {
              seatsAvailable: data.ride.seatsAvailable,
              status: data.ride.status,
              matches: data.ride.matches, // Make sure matches are updated
            },
          })
        );
      }
    });

    this.socket.on("ride:status_changed", (data) => {
      store.dispatch(
        addNotification({
          type: "ride_status_changed",
          title: "Ride Status Updated",
          message: `Ride status changed to ${data.status}`,
          rideId: data.rideId,
          data: data,
        })
      );
      if (data.rideId && data.ride) {
        store.dispatch(
          updateRide({
            rideId: data.rideId,
            updates: {
              status: data.status,
              hasStarted: data.ride.hasStarted,
              hasEnded: data.ride.hasEnded,
              endTime: data.ride.endTime,
              ...data.ride,
            },
          })
        );
      }
    });

    this.socket.on("rating:submitted", (data) => {
      store.dispatch(
        addNotification({
          type: "rating_submitted",
          title: "New Rating",
          message: `Someone rated a participant in your ride`,
          rideId: data.rideId,
          data: data,
        })
      );

      // Trigger a custom event to refresh ratings
      window.dispatchEvent(
        new CustomEvent("ratingSubmitted", {
          detail: {
            rideId: data.rideId,
            ratedUserId: data.rating.ratedUser._id || data.rating.ratedUser,
          },
        })
      );
    });

    // Generic notification
    this.socket.on("notification", (data) => {
      store.dispatch(
        addNotification({
          type: data.type || "info",
          title: data.title || "Notification",
          message: data.message || "",
          data: data.data,
        })
      );
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnecting = false;
      store.dispatch(setConnected(false));
    }
  }

  emit(event, data) {
    if (this.socket?.connected) {
      this.socket.emit(event, data);
    } else {
      console.warn("Socket not connected, cannot emit:", event);
    }
  }

  isConnected() {
    return this.socket?.connected || false;
  }
}

// Export singleton instance
export const websocketService = new WebSocketService();
export default websocketService;
