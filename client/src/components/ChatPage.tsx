import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  FaBars,
  FaBell,
  FaChartLine,
  FaClipboardList,
  FaComments,
  FaPlusCircle,
  FaSeedling,
  FaShoppingCart,
  FaSignOutAlt,
  FaTimes,
  FaUserCircle,
  FaWarehouse,
} from 'react-icons/fa';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import './ChatPage.css';

interface ChatUser {
  id: number;
  name: string;
  role: string;
}

interface ListingInfo {
  id: number;
  name: string;
  category: string;
  image?: string | null;
  price?: string;
}

interface MessageItem {
  id: number;
  body: string;
  senderId: number;
  read: boolean;
  createdAt: string;
  sender?: ChatUser;
}

interface ConversationItem {
  id: number;
  listing: ListingInfo | null;
  otherUser: ChatUser;
  lastMessage: MessageItem | null;
  unreadCount: number;
  updatedAt: string;
}

const ChatPage: React.FC = () => {
  const { token, name, role, userId, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [otherUser, setOtherUser] = useState<ChatUser | null>(null);
  const [listing, setListing] = useState<ListingInfo | null>(null);
  const [draft, setDraft] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const bootstrappedRef = useRef(false);

  const isFarmer = role === 'FARMER';
  const homePath = isFarmer ? '/dashboard' : '/buyer-dashboard';

  const go = (path: string) => {
    setSidebarOpen(false);
    navigate(path);
  };

  useEffect(() => {
    document.body.classList.toggle('sidebar-open', sidebarOpen);
    return () => document.body.classList.remove('sidebar-open');
  }, [sidebarOpen]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) || null,
    [conversations, activeId]
  );

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConversations = async () => {
    try {
      const res = await fetch('/api/chat/conversations', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to load conversations');
      const data = await res.json();
      setConversations(data);
      return data as ConversationItem[];
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setLoadingList(false);
    }
  };

  const loadConversation = async (id: number, { quiet = false } = {}) => {
    if (!quiet) setLoadingThread(true);
    try {
      const res = await fetch(`/api/chat/conversations/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to load messages');
      const data = await res.json();
      setActiveId(data.id);
      setMessages(data.messages || []);
      setOtherUser(data.otherUser);
      setListing(data.listing);
      await fetchConversations();
    } catch (err: any) {
      if (!quiet) setError(err.message);
    } finally {
      if (!quiet) setLoadingThread(false);
    }
  };

  const openFromQuery = async () => {
    const listingId = searchParams.get('listingId');
    const farmerId = searchParams.get('farmerId');
    const buyerId = searchParams.get('buyerId');
    if (!listingId && !farmerId && !buyerId) return;

    setOpening(true);
    setError(null);
    try {
      const body: Record<string, number> = {};
      if (listingId) body.listingId = Number(listingId);
      if (farmerId) body.farmerId = Number(farmerId);
      if (buyerId) body.buyerId = Number(buyerId);

      const res = await fetch('/api/chat/conversations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to start conversation');
      }
      const data = await res.json();
      setSearchParams({});
      await fetchConversations();
      await loadConversation(data.id);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setOpening(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    (async () => {
      const list = await fetchConversations();
      if (!bootstrappedRef.current) {
        bootstrappedRef.current = true;
        const hasQuery =
          searchParams.get('listingId') ||
          searchParams.get('farmerId') ||
          searchParams.get('buyerId');
        if (hasQuery) {
          await openFromQuery();
        } else if (list.length > 0) {
          await loadConversation(list[0].id);
        }
      }
    })();
  }, [token]);

  useEffect(() => {
    if (!activeId || !token) return;
    const timer = window.setInterval(() => {
      loadConversation(activeId, { quiet: true });
      fetchConversations();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [activeId, token]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !draft.trim()) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/chat/conversations/${activeId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ body: draft.trim() }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to send message');
      }
      const message = await res.json();
      setMessages((prev) => [...prev, message]);
      setDraft('');
      fetchConversations();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const formatTime = (value: string) =>
    new Date(value).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className={`chat-page ${isFarmer ? 'dashboard-wrapper' : 'dashboard-container'}`}>
      <div className="mobile-header">
        <button
          className="hamburger-btn"
          onClick={() => setSidebarOpen((v) => !v)}
          type="button"
          aria-label={sidebarOpen ? 'Close navigation' : 'Open navigation'}
        >
          {sidebarOpen ? <FaTimes size={18} /> : <FaBars size={18} />}
        </button>
      </div>

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <FaSeedling className="logo-icon" />
          <h2>FarmSmart</h2>
        </div>
        <ul className="sidebar-links">
          {isFarmer ? (
            <>
              <li onClick={() => go('/dashboard')}>
                <FaChartLine /> <span>Dashboard</span>
              </li>
              <li onClick={() => go('/add-crops')}>
                <FaPlusCircle /> <span>Add Crops</span>
              </li>
              <li onClick={() => go('/add-livestock')}>
                <FaPlusCircle /> <span>Add Livestock</span>
              </li>
              <li onClick={() => go('/inventory')}>
                <FaWarehouse /> <span>Inventory</span>
              </li>
              <li onClick={() => go('/notifications')}>
                <FaBell /> <span>Notifications</span>
              </li>
              <li className="active" onClick={() => setSidebarOpen(false)}>
                <FaComments /> <span>Messages</span>
              </li>
            </>
          ) : (
            <>
              <li onClick={() => go('/buyer-dashboard')}>
                <FaChartLine /> Dashboard
              </li>
              <li onClick={() => go('/orders')}>
                <FaClipboardList /> My Orders
              </li>
              <li onClick={() => go('/cart')}>
                <FaShoppingCart /> Cart
              </li>
              <li className="active" onClick={() => setSidebarOpen(false)}>
                <FaComments /> Messages
              </li>
            </>
          )}
        </ul>
        <div className="sidebar-footer">
          <FaUserCircle className="profile-icon" />
          <p className="profile-name">{name || 'User'}</p>
          <button onClick={logout} className="logout-btn" type="button">
            <FaSignOutAlt /> Logout
          </button>
        </div>
      </aside>

      <div
        className={`mobile-overlay ${sidebarOpen ? 'show' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <main className="main">
        <header className="header">
          <h1>Messages</h1>
          <p>
            {isFarmer
              ? 'Talk with buyers about listings, pricing, and delivery.'
              : 'Message farmers to ask about produce, stock, and orders.'}
          </p>
        </header>

        {error && <small className="error">{error}</small>}
        {opening && <p className="no-results">Opening conversation...</p>}

        <div className="chat-layout">
          <section className="chat-list-panel">
            <div className="chat-panel-header">
              <h2>Conversations</h2>
              <p>{conversations.length} thread{conversations.length === 1 ? '' : 's'}</p>
            </div>
            {loadingList ? (
              <div className="chat-empty">Loading...</div>
            ) : conversations.length === 0 ? (
              <div className="chat-empty">
                No conversations yet.
                <div style={{ marginTop: '0.75rem' }}>
                  <button className="chat-message-btn" type="button" onClick={() => navigate(homePath)}>
                    Browse marketplace
                  </button>
                </div>
              </div>
            ) : (
              <ul className="chat-list">
                {conversations.map((conversation) => (
                  <li key={conversation.id}>
                    <button
                      type="button"
                      className={`chat-list-item ${activeId === conversation.id ? 'active' : ''}`}
                      onClick={() => loadConversation(conversation.id)}
                    >
                      <div className="chat-list-top">
                        <strong>{conversation.otherUser?.name || 'User'}</strong>
                        {conversation.unreadCount > 0 && (
                          <span className="chat-unread">{conversation.unreadCount}</span>
                        )}
                      </div>
                      <div className="chat-list-meta">
                        {conversation.listing?.name || 'General chat'}
                      </div>
                      <div className="chat-list-preview">
                        {conversation.lastMessage?.body || 'No messages yet'}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="chat-thread-panel">
            {!activeId ? (
              <div className="chat-empty">Select a conversation to start chatting.</div>
            ) : (
              <>
                <div className="chat-panel-header">
                  <h3>{otherUser?.name || activeConversation?.otherUser?.name || 'Chat'}</h3>
                  <p>
                    {listing?.name || activeConversation?.listing?.name
                      ? `About: ${listing?.name || activeConversation?.listing?.name}`
                      : 'Direct conversation'}
                  </p>
                </div>

                <div className="chat-messages">
                  {loadingThread ? (
                    <div className="chat-empty">Loading messages...</div>
                  ) : messages.length === 0 ? (
                    <div className="chat-empty">Say hello and start the discussion.</div>
                  ) : (
                    messages.map((message) => {
                      const mine = message.senderId === userId;
                      return (
                        <div
                          key={message.id}
                          className={`chat-bubble ${mine ? 'mine' : 'theirs'}`}
                        >
                          <p>{message.body}</p>
                          <time>{formatTime(message.createdAt)}</time>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <form className="chat-compose" onSubmit={handleSend}>
                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Type your message..."
                    rows={2}
                    maxLength={2000}
                  />
                  <button type="submit" disabled={sending || !draft.trim()}>
                    {sending ? 'Sending...' : 'Send'}
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};

export default ChatPage;
