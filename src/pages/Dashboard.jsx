import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  fetchConversations,
  fetchMessages,
  sendMessage as apiSend,
} from "../lib/api.js";


export default function Dashboard() {
  const navigate = useNavigate();
  const user = localStorage.getItem("auth_user");

  // Redirect if not signed in
  useEffect(() => {
    if (!user) navigate("/login", { replace: true });
  }, [user, navigate]);

  function logout() {
    localStorage.removeItem("auth_user");
    navigate("/login", { replace: true });
  }

  // Data state
  const [loading, setLoading] = useState(true);
  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState(null);

  const [messagesByConversation, setMessagesByConversation] = useState({});
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");

  // Load conversations on mount
  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        setLoading(true);
        const convos = await fetchConversations();
        if (!alive) return;

        setConversations(convos);
        setSelectedId(convos[0]?.id ?? null);

        // Preload messages for first conversation
        if (convos[0]?.id) {
          const msgs = await fetchMessages(convos[0].id);
          if (!alive) return;
          setMessagesByConversation((prev) => ({ ...prev, [convos[0].id]: msgs }));
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, []);

  // Load messages when selecting a conversation (lazy load)
  useEffect(() => {
    let alive = true;

    async function loadMsgs() {
      if (!selectedId) return;
      if (messagesByConversation[selectedId]) return; // already loaded

      const msgs = await fetchMessages(selectedId);
      if (!alive) return;

      setMessagesByConversation((prev) => ({ ...prev, [selectedId]: msgs }));
    }

    loadMsgs();
    return () => {
      alive = false;
    };
  }, [selectedId, messagesByConversation]);

  const selectedConversation = useMemo(() => {
    return conversations.find((c) => c.id === selectedId) || null;
  }, [conversations, selectedId]);

  // Search (case-insensitive, partial match)
  const filteredConversations = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => c.name.toLowerCase().includes(q));
  }, [conversations, query]);

  // Send message (optimistic update)
  async function sendMessage() {
    const text = draft.trim();
    if (!text || !selectedId) return;

    // optimistic add
    setMessagesByConversation((prev) => {
      const current = prev[selectedId] || [];
      const nextId = current.length ? current[current.length - 1].id + 1 : 1;
      const optimistic = { id: nextId, from: "You", text };
      return { ...prev, [selectedId]: [...current, optimistic] };
    });

    setDraft("");

    try {
      await apiSend(selectedId, text);
      // (we don't need to do anything else because optimistic already matches)
    } catch (e) {
      // rollback on failure
      setMessagesByConversation((prev) => {
        const current = prev[selectedId] || [];
        return { ...prev, [selectedId]: current.slice(0, -1) };
      });
      alert("Failed to send message (fake API error).");
    }
  }

  function onDraftKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  if (!user) return null;

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Top Bar */}
      <div
        style={{
          padding: 16,
          borderBottom: "1px solid #ddd",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
        }}
      >
        <strong>Messaging Dashboard</strong>

        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <span>
            Signed in as: <strong>{user}</strong>
          </span>
          <button onClick={logout}>Logout</button>
        </div>
      </div>

      {/* Body */}
      <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
        {/* Sidebar */}
        <div
          style={{
            width: 320,
            borderRight: "1px solid #ddd",
            padding: 16,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <h3 style={{ margin: 0 }}>Conversations</h3>

          <input
            placeholder="Search..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ width: "100%", padding: 8 }}
          />

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              overflow: "auto",
              paddingRight: 4,
            }}
          >
            {loading ? (
              <div style={{ opacity: 0.7 }}>Loading...</div>
            ) : filteredConversations.length === 0 ? (
              <div style={{ opacity: 0.7 }}>No conversations found.</div>
            ) : (
              filteredConversations.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  style={{
                    textAlign: "left",
                    padding: 10,
                    border: "1px solid #ddd",
                    background: c.id === selectedId ? "#f3f3f3" : "white",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                  }}
                >
                  <span>{c.name}</span>

                  {/* Tiny unread badge */}
                  {c.unread > 0 && (
                    <span
                      style={{
                        fontSize: 10,
                        padding: "2px 6px",
                        borderRadius: 999,
                        border: "1px solid #ddd",
                        lineHeight: 1.2,
                        opacity: 0.85,
                      }}
                    >
                      {c.unread}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Main Panel */}
        <div style={{ flex: 1, padding: 16, display: "flex", flexDirection: "column", minHeight: 0 }}>
          <div style={{ marginBottom: 12 }}>
            <h3 style={{ margin: 0 }}>Conversation</h3>
            <div style={{ opacity: 0.8, marginTop: 4 }}>
              Selected: <strong>{selectedConversation?.name || "None"}</strong>
            </div>
          </div>

          {/* Messages */}
          <div
            style={{
              flex: 1,
              overflow: "auto",
              padding: 12,
              border: "1px solid #ddd",
              borderRadius: 8,
              display: "flex",
              flexDirection: "column",
              gap: 8,
              minHeight: 0,
            }}
          >
            {!selectedId ? (
              <div style={{ opacity: 0.7 }}>Select a conversation to view messages.</div>
            ) : (messagesByConversation[selectedId] || []).length === 0 ? (
              <div style={{ opacity: 0.7 }}>No messages yet.</div>
            ) : (
              (messagesByConversation[selectedId] || []).map((m) => (
                <div
                  key={m.id}
                  style={{
                    padding: 10,
                    border: "1px solid #ddd",
                    borderRadius: 8,
                    alignSelf: m.from === "You" ? "flex-end" : "flex-start",
                    maxWidth: "70%",
                    background: m.from === "You" ? "#fafafa" : "white",
                  }}
                >
                  <div style={{ fontSize: 12, opacity: 0.7 }}>{m.from}</div>
                  <div>{m.text}</div>
                </div>
              ))
            )}
          </div>

          {/* Composer */}
          <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onDraftKeyDown}
              placeholder="Type a message..."
              rows={2}
              style={{ flex: 1, padding: 10, resize: "none" }}
              disabled={!selectedId}
            />
            <button onClick={sendMessage} disabled={!selectedId || !draft.trim()}>
              Send
            </button>
          </div>

          <div style={{ marginTop: 6, fontSize: 12, opacity: 0.6 }}>
            Tip: Press Enter to send • Shift+Enter for new line
          </div>
        </div>
      </div>
    </div>
  );
}
