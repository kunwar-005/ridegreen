import { Server } from "socket.io";
import { verifyToken } from "../utils/jwt.js";
import User from "../models/User.model.js";

let io = null;

export const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || "http://localhost:5173",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // Authentication middleware for socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) {
        return next(new Error("Authentication error: No token provided"));
      }

      const decoded = verifyToken(token);
      const user = await User.findById(decoded.userId).select("-passwordHash");

      if (!user) {
        return next(new Error("Authentication error: User not found"));
      }

      socket.userId = decoded.userId;
      socket.user = user;
      next();
    } catch (error) {
      next(new Error("Authentication error: Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    // Join user-specific room
    socket.join(`user:${socket.userId}`);

    // Join ride-specific rooms if needed
    socket.on("join:ride", (rideId) => {
      socket.join(`ride:${rideId}`);
    });

    socket.on("leave:ride", (rideId) => {
      socket.leave(`ride:${rideId}`);
    });

    // Chat events
    socket.on("chat:message", (data) => {
      const { rideId, message, receiverId } = data;
      // Broadcast to ride room
      io.to(`ride:${rideId}`).emit("chat:new_message", {
        ...data,
        sender: socket.userId,
        senderInfo: socket.user,
        timestamp: new Date(),
      });
    });

    // Location tracking events
    socket.on("location:update", (data) => {
      const { rideId, latitude, longitude, heading, speed } = data;
      // Broadcast to ride room
      io.to(`ride:${rideId}`).emit("location:updated", {
        userId: socket.userId,
        userInfo: socket.user,
        latitude,
        longitude,
        heading,
        speed,
        timestamp: new Date(),
      });
    });

    socket.on("disconnect", () => {});
  });

  return io;
};

// Helper functions to emit events
export const emitRideCreated = (ride) => {
  if (io) {
    io.emit("ride:created", { ride });
  }
};

export const emitRideUpdated = (ride) => {
  if (io) {
    // Emit to all users
    io.emit("ride:updated", { ride });
    // Also emit to ride-specific room
    io.to(`ride:${ride._id}`).emit("ride:updated", { ride });
  }
};

export const emitRideCancelled = (ride) => {
  if (io) {
    io.emit("ride:cancelled", { ride });
    io.to(`ride:${ride._id}`).emit("ride:cancelled", { ride });
  }
};

export const emitRideBooked = (ride, booking, isOwner = false) => {
  if (io) {
    const data = { ride, booking, isOwner };

    // Emit to ride creator
    io.to(`user:${ride.creator}`).emit("ride:booked", {
      ...data,
      isOwner: true,
    });

    // Emit to passenger
    booking.passengers.forEach((passengerId) => {
      if (String(passengerId) !== String(ride.creator)) {
        io.to(`user:${passengerId}`).emit("ride:booked", {
          ...data,
          isOwner: false,
        });
      }
    });

    // Emit to ride room
    io.to(`ride:${ride._id}`).emit("ride:booked", data);
  }
};

export const emitRideStatusChanged = (rideId, status, ride) => {
  if (io) {
    const data = { rideId, status, ride };
    io.emit("ride:status_changed", data);
    io.to(`ride:${rideId}`).emit("ride:status_changed", data);
  }
};

export const emitNotification = (userId, notification) => {
  if (io) {
    io.to(`user:${userId}`).emit("notification", notification);
    `📢 Emitted notification to user ${userId}`;
  }
};

export const emitRatingSubmitted = (rideId, rating) => {
  if (io) {
    const data = { rideId, rating };
    io.emit("rating:submitted", data);
    io.to(`ride:${rideId}`).emit("rating:submitted", data);
  }
};

// Emit chat message
export const emitChatMessage = (rideId, message, senderInfo) => {
  if (io) {
    const messageData = {
      _id: message._id,
      message: message.message,
      sender: message.sender,
      receiver: message.receiver,
      messageType: message.messageType || "text",
      createdAt: message.createdAt || new Date(),
      read: message.read || false,
      ride: rideId,
      rideId: rideId,
      senderInfo: senderInfo || message.sender,
      timestamp: new Date(),
    };

    io.to(`ride:${rideId}`).emit("chat:new_message", messageData);
  }
};

// Emit location update
export const emitLocationUpdate = (rideId, location, userInfo) => {
  if (io) {
    io.to(`ride:${rideId}`).emit("location:updated", {
      ...location,
      userInfo,
      timestamp: new Date(),
    });
  }
};

export const getIO = () => {
  if (!io) {
    throw new Error("Socket.IO not initialized!");
  }
  return io;
};
