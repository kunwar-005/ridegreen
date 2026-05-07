import { useState, useEffect, useRef } from "react";
import { Send, MessageCircle } from "lucide-react";
import { getRideChat, sendChatMessage } from "../api/chatAPI";
import websocketService from "../services/websocketService";
import { useAppSelector } from "../store/hooks";

const ChatWindow = ({ rideId, onClose }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);
  const { user } = useAppSelector((state) => state.auth);

  useEffect(() => {
    fetchMessages();
    
    // Join ride room for real-time updates
    if (websocketService.isConnected()) {
      websocketService.emit("join:ride", rideId);
    } else {
      // Wait for connection and then join
      const checkConnection = setInterval(() => {
        if (websocketService.isConnected()) {
          websocketService.emit("join:ride", rideId);
          clearInterval(checkConnection);
        }
      }, 500);
      
      // Cleanup interval after 10 seconds
      setTimeout(() => clearInterval(checkConnection), 10000);
    }

    // Listen for new messages
    const handleNewMessage = (data) => {
      // Check if message belongs to this ride
      const messageRideId = data.ride || data.rideId || (data.sender && data.ride);
      
      if (String(messageRideId) === String(rideId)) {
        // Check if message already exists (prevent duplicates)
        setMessages((prev) => {
          const exists = prev.some(msg => 
            String(msg._id) === String(data._id)
          );
          if (exists) return prev;
          
          // Format message to match expected structure
          const formattedMessage = {
            _id: data._id,
            message: data.message,
            sender: data.sender || data.senderInfo,
            receiver: data.receiver,
            messageType: data.messageType || "text",
            createdAt: data.createdAt || data.timestamp || new Date(),
            read: data.read || false,
          };
          
          return [...prev, formattedMessage];
        });
        scrollToBottom();
      }
    };

    // Listen for chat messages
    if (websocketService.socket) {
      websocketService.socket.on("chat:new_message", handleNewMessage);
    }

    // Also listen for connection to join room
    const handleConnect = () => {
      if (websocketService.isConnected()) {
        websocketService.emit("join:ride", rideId);
      }
    };

    if (websocketService.socket) {
      websocketService.socket.on("connect", handleConnect);
    }

    return () => {
      if (websocketService.socket) {
        websocketService.socket.off("chat:new_message", handleNewMessage);
        websocketService.socket.off("connect", handleConnect);
      }
      if (websocketService.isConnected()) {
        websocketService.emit("leave:ride", rideId);
      }
    };
  }, [rideId]);

  const fetchMessages = async () => {
    try {
      const res = await getRideChat(rideId);
      setMessages(res.data.messages || []);
      scrollToBottom();
    } catch (error) {
      console.error("Failed to fetch messages:", error);
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || sending) return;

    const messageText = newMessage.trim();
    setNewMessage("");
    setSending(true);
    
    try {
      const res = await sendChatMessage(rideId, messageText);
      
      // Add message to list (it will also come via WebSocket, but add immediately for instant feedback)
      const sentMessage = res.data.message;
      setMessages((prev) => {
        // Check if already exists (from WebSocket)
        const exists = prev.some(msg => String(msg._id) === String(sentMessage._id));
        if (exists) return prev;
        return [...prev, sentMessage];
      });
      
      scrollToBottom();
    } catch (error) {
      console.error("Failed to send message:", error);
      // Restore message on error
      setNewMessage(messageText);
      alert(error.response?.data?.message || "Failed to send message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const isMyMessage = (message) => {
    const senderId = message.sender?._id || message.sender || message.senderInfo?._id;
    const userId = user?.userId || user?._id || user?.id;
    return String(senderId) === String(userId);
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading messages...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow-lg border border-gray-200">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-green-50">
        <div className="flex items-center gap-2">
          <MessageCircle className="w-5 h-5 text-green-600" />
          <h3 className="font-semibold text-gray-900">Ride Chat</h3>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-gray-50">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <MessageCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((message, index) => {
            const isMine = isMyMessage(message);
            const senderName = message.sender?.name?.first || 
                              message.sender?.name ||
                              message.senderInfo?.name?.first ||
                              message.senderInfo?.name ||
                              "Unknown";
            
            // Group consecutive messages from same sender
            const prevMessage = index > 0 ? messages[index - 1] : null;
            const showSenderName = !isMine && (
              !prevMessage || 
              String(prevMessage.sender?._id || prevMessage.sender) !== String(message.sender?._id || message.sender) ||
              new Date(message.createdAt) - new Date(prevMessage.createdAt) > 300000 // 5 minutes
            );

            return (
              <div
                key={message._id || `msg-${index}`}
                className={`flex ${isMine ? "justify-end" : "justify-start"} ${showSenderName ? "mt-3" : "mt-1"}`}
              >
                <div
                  className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl shadow-sm ${
                    isMine
                      ? "bg-green-600 text-white rounded-br-sm"
                      : "bg-white text-gray-900 border border-gray-200 rounded-bl-sm"
                  }`}
                >
                  {showSenderName && (
                    <div className="text-xs font-semibold mb-1 opacity-75">
                      {senderName}
                    </div>
                  )}
                  <div className="text-sm break-words whitespace-pre-wrap">{message.message}</div>
                  <div
                    className={`text-xs mt-1 ${
                      isMine ? "text-green-100" : "text-gray-500"
                    }`}
                  >
                    {formatTime(message.createdAt)}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200 bg-white">
        <div className="flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            disabled={sending}
            onKeyPress={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage(e);
              }
            }}
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || sending}
            className="px-4 py-2 bg-green-600 text-white rounded-full hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
          >
            {sending ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatWindow;

