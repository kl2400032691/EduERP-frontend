import { useEffect, useState } from "react";
import {
  clearChatHistory,
  deleteChatMessage,
  listChatHistory,
  sendChatMessage,
  updateChatMessage,
} from "../services/api";
import "./management.css";

export default function Chatbot() {
  const [input, setInput] = useState("");
  const [chat, setChat] = useState([]);
  const [editingId, setEditingId] = useState("");
  const [editingText, setEditingText] = useState("");

  const load = async () => {
    const data = await listChatHistory();
    setChat(data);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSend = async () => {
    if (!input.trim()) return;
    await sendChatMessage(input);
    setInput("");
    load();
  };

  const handleDelete = async (id) => {
    await deleteChatMessage(id);
    if (editingId === id) {
      setEditingId("");
      setEditingText("");
    }
    load();
  };

  const handleStarToggle = async (row) => {
    await updateChatMessage(row.id, { starred: !row.starred });
    load();
  };

  const startEdit = (row) => {
    setEditingId(row.id);
    setEditingText(row.userMessage);
  };

  const saveEdit = async () => {
    if (!editingText.trim() || !editingId) return;
    await updateChatMessage(editingId, { userMessage: editingText.trim() });
    setEditingId("");
    setEditingText("");
    load();
  };

  const wipeChat = async () => {
    await clearChatHistory();
    setEditingId("");
    setEditingText("");
    load();
  };

  return (
    <div className="management-page">
      <div className="hero-row">
        <h2>ChatGPT Bot Assistant</h2>
        <p>{chat.length} conversation item(s)</p>
      </div>

      <div className="chat-panel">
        <textarea
          rows="3"
          placeholder="Ask about students, teachers, attendance, location tracking, or QR flow"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
          <button type="button" onClick={handleSend}>
            Send Message
          </button>
          <button type="button" className="ghost" onClick={wipeChat}>
            Clear All
          </button>
        </div>
      </div>

      <div>
        {chat.length === 0 && <p style={{ color: "#94a3b8" }}>No conversation yet.</p>}
        {chat.map((row) => (
          <div className="chat-message" key={row.id}>
            <div className="meta">{new Date(row.createdAt).toLocaleString()}</div>
            <p>
              <strong>You:</strong> {row.userMessage}
            </p>
            <p>
              <strong>Bot:</strong> {row.botReply}
            </p>

            {editingId === row.id ? (
              <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                <input value={editingText} onChange={(e) => setEditingText(e.target.value)} />
                <button type="button" className="small" onClick={saveEdit}>
                  Save
                </button>
                <button type="button" className="small ghost" onClick={() => setEditingId("")}> 
                  Cancel
                </button>
              </div>
            ) : (
              <div className="actions">
                <button type="button" className="small" onClick={() => startEdit(row)}>
                  Edit
                </button>
                <button type="button" className="small" onClick={() => handleStarToggle(row)}>
                  {row.starred ? "Unstar" : "Star"}
                </button>
                <button type="button" className="small danger" onClick={() => handleDelete(row.id)}>
                  Delete
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}