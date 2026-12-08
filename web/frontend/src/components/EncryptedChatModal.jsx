import React, { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import { stockgoApi } from "../services/api";
import "./EncryptedChatModal.css";

export default function EncryptedChatModal({ proposalId, onClose, showToast }) {
  const [chatRoom, setChatRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const boxRef = useRef(null);

  const loadChat = async () => {
    try {
      const res = await stockgoApi.getEncryptedChatRoom(proposalId);
      setChatRoom(res.chatRoom);
      setMessages(res.chatRoom.messages || []);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  useEffect(() => {
    loadChat();

    const token = localStorage.getItem("stockgo_token");
    const socket = io(stockgoApi.getBaseUrl(), {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    socket.emit("join_proposal_chat", proposalId);

    socket.on("new_chat_message", (newMsg) => {
      if (String(newMsg.proposal) === String(proposalId)) {
        setMessages((prev) => {
          const exists = prev.some((m) => String(m._id) === String(newMsg._id));
          return exists ? prev : [...prev, newMsg];
        });
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [proposalId]);

  useEffect(() => {
    if (boxRef.current) {
      boxRef.current.scrollTop = boxRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      const res = await stockgoApi.sendEncryptedChatMessage(proposalId, text.trim());
      setText("");
      if (res.chatMessage?.wasMaskedByAntiBypass) {
        showToast("Anti-Bypass Firewall: Phone number / contact mask kar diya gaya!", true);
      }
      setMessages((prev) => {
        const exists = prev.some((m) => String(m._id) === String(res.chatMessage._id));
        return exists ? prev : [...prev, res.chatMessage];
      });
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setSending(false);
    }
  };

  const handleVoiceNote = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setSending(true);
    try {
      const res = await stockgoApi.sendEncryptedChatVoiceNote(proposalId, file);
      setMessages((prev) => {
        const exists = prev.some((m) => String(m._id) === String(res.chatMessage._id));
        return exists ? prev : [...prev, res.chatMessage];
      });
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 sg-modal-backdrop flex items-center justify-center p-4">
      <div className="max-w-xl w-full rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl p-6 space-y-4">
        <div className="flex items-start justify-between border-b border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-teal-500/20 text-teal-300 border border-teal-500/30"> Socket.io Live Encrypted Chat
              </span>
              <span className="text-xs text-slate-400"> {chatRoom?.proposalStatus || "Negotiation"}
              </span>
            </div>
            <h3 className="text-base font-extrabold text-white mt-1"> {chatRoom?.targetListing?.title || "Deal Negotiation Room"}
            </h3>
          </div>
          <button
            type="button" onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 text-slate-300 hover:text-white font-bold cursor-pointer"
          >
            
          </button>
        </div>

        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 font-semibold"> {chatRoom?.antiBypassStatus || "Anti-Bypass Regex Firewall Active: Phone numbers & WhatsApp links are masked until 2% Deal Unlock."}
        </div>

        <div
          ref={boxRef}
          className="sg-chat-messages-box p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3"
        > {messages.length === 0 ? (
            <p className="text-center text-xs text-slate-500 py-16"> Abhi koi message nahi hai. Maal ki quality, cartoons ya rate par baat shuru karein!
            </p> ) : (
            messages.map((m, idx) => (
              <div
                key={m._id || idx}
                className={`p-3 rounded-2xl max-w-[82%] text-xs space-y-1 ${
                  m.senderRole === "Buyer"
                    ? "ml-auto sg-chat-bubble-own font-semibold"
                    : "mr-auto sg-chat-bubble-other border border-slate-800"
                }`}
              >
                <div className="flex items-center justify-between gap-3 text-[10px] opacity-75 font-bold">
                  <span>{m.senderRole}</span> {m.wasMaskedByAntiBypass && (
                    <span className="px-1.5 py-0.5 rounded bg-rose-950 text-rose-200"> Number Masked
                    </span> )}
                </div>
                <p className="leading-relaxed">{m.messageText}</p>
                {m.audioVoiceNoteUrl && (
                  <audio controls src={m.audioVoiceNoteUrl} className="w-full mt-1" aria-label="Voice note" />
                )}
              </div> ))
          )}
        </div>

        <form onSubmit={handleSend} className="flex items-center gap-2">
          <input
            type="text" value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Message likhein (Phone numbers 2% Deal Unlock tak mask ho jayenge)..."className="flex-1 px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
          <label className="px-3 py-3 rounded-xl bg-slate-800 text-slate-200 font-extrabold text-xs cursor-pointer" aria-label="Attach voice note">
            Voice
            <input type="file" accept="audio/*" className="hidden" onChange={handleVoiceNote} disabled={sending} />
          </label>
          <button
            type="submit" disabled={sending}
            className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer"
          > {sending ? "..." : "Send →"}
          </button>
        </form>
      </div>
    </div> );
}
