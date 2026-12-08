const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { corsOrigin } = require("./cors");

let ioInstance = null;

// A socket may join `proposal:<id>` only when it is authenticated, the
// proposal exists, and the socket user is a party (buyer or seller) to it.
// Fails closed on any lookup error.
const canJoinProposalRoom = async (userId, proposalId) => {
  try {
    if (!userId) return { allowed: false, reason: "Login zaroori hai!" };
    const id = proposalId && typeof proposalId === "object" ? proposalId.proposalId || proposalId.id : proposalId;
    if (!id || !mongoose.Types.ObjectId.isValid(String(id))) {
      return { allowed: false, reason: "Proposal ID ghalat hai!" };
    }
    const Proposal = require("../models/Proposal");
    const proposal = await Proposal.findById(String(id)).select("buyer seller").lean();
    if (!proposal) return { allowed: false, reason: "Proposal nahi mila!" };
    const isParty = String(proposal.buyer) === String(userId) || String(proposal.seller) === String(userId);
    if (!isParty) return { allowed: false, reason: "Yeh chat room sirf is deal ke Buyer aur Seller ke liye hai!" };
    return { allowed: true, proposalId: String(proposal._id) };
  } catch (err) {
    return { allowed: false, reason: "Chat room check nahi ho saka!" };
  }
};

exports.canJoinProposalRoom = canJoinProposalRoom;

exports.initSocketServer = (httpServer) => {
  try {
    if (ioInstance) return ioInstance;

    ioInstance = new Server(httpServer, {
      cors: {
        origin: corsOrigin,
        methods: ["GET", "POST", "PUT", "DELETE"],
      },
      pingTimeout: 60000,
      pingInterval: 25000,
      maxHttpBufferSize: 1024 * 1024,
    });

    ioInstance.use((socket, next) => {
      try {
        const rawToken =
          socket.handshake.auth?.token ||
          socket.handshake.headers?.authorization ||
          socket.handshake.query?.token;

        if (rawToken) {
          const cleanToken = String(rawToken).replace(/^Bearer\s+/i, "");
          const decoded = jwt.verify(cleanToken, process.env.JWT_SECRET);
          if (decoded && decoded.id) {
            socket.userId = String(decoded.id);
          }
        }
        next();
      } catch (err) {
        next();
      }
    });

    ioInstance.on("connection", (socket) => {
      try {
        if (socket.userId) {
          socket.join(`user:${socket.userId}`);
        }

        socket.on("join_user_room", (userId) => {
          try {
            // Private user rooms must only be joinable by that authenticated user.
            if (socket.userId && String(userId) === socket.userId) {
              socket.join(`user:${socket.userId}`);
            }
          } catch (err) {}
        });

        socket.on("join_proposal_chat", async (proposalId, ack) => {
          const reply = (success, message) => {
            try {
              if (typeof ack === "function") ack({ success, message });
              if (!success) socket.emit("proposal_room_error", { success: false, message });
            } catch (err) {}
          };
          try {
            const check = await canJoinProposalRoom(socket.userId, proposalId);
            if (!check.allowed) return reply(false, check.reason);
            socket.join(`proposal:${check.proposalId}`);
            return reply(true, "Proposal chat room join ho gaya!");
          } catch (err) {
            return reply(false, "Chat room join nahi ho saka!");
          }
        });

        socket.on("join_auction_room", (listingId) => {
          try {
            if (listingId) socket.join(`auction:${String(listingId)}`);
          } catch (err) {}
        });

        socket.on("join_city_mandi", (city) => {
          try {
            if (city) socket.join(`city:${String(city).trim().toLowerCase()}`);
          } catch (err) {}
        });
      } catch (err) {}
    });

    return ioInstance;
  } catch (error) {
    console.error("Socket Init Error:", error.message);
    return null;
  }
};

exports.getIO = () => ioInstance;

exports.emitToRoom = (roomName, eventName, payload) => {
  try {
    if (ioInstance && roomName && eventName) {
      ioInstance.to(roomName).emit(eventName, payload);
    }
  } catch (error) {}
};
