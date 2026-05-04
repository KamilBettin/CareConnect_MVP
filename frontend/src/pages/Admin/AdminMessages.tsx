
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { messageApi, getAxiosErrorMessage } from '../../services/api';
import type { MessageDto } from '../../services/types';

// // Keep UI-specific state local to this component to avoid over-generalizing shared types
type ReplyState = {
  [messageId: number]: {
    open: boolean;
    body: string;
    sending: boolean;
    error?: string;
  };
};
type ViewRepliesState = { 
  [messageId: number]: boolean; }; // Whether replies are visible in actions column


export default function AdminMessages() {
  const [messages, setMessages] = useState<MessageDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>();
  const [info, setInfo] = useState<string | undefined>();
  const [viewReplies, setViewReplies] = useState<ViewRepliesState>({});
  const [reply, setReply] = useState<ReplyState>({});
  const [search, setSearch] = useState('');
  const [showOnlyUnreplied, setShowOnlyUnreplied] = useState(false);
  

  const navigate = useNavigate();

 
  const flashInfo = (msg: string, ms = 3000) => {
    setInfo(msg);
    window.setTimeout(() => setInfo(undefined), ms);
  };

  const load = async () => {
      setLoading(true);
      setError(undefined);
    try {
      const data = await messageApi.list();
      setMessages(data);

    } catch (err: unknown) {
      const status = (err as any)?.response?.status;
      const errorMessage = getAxiosErrorMessage(err, 'Failed to load messages');

      setError(errorMessage);
      console.error('AdminMessages.load error:', err);

    if (status === 401 || status === 403) {
      navigate(`/login?returnTo=${encodeURIComponent('/admin/messages')}`);
    }

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);


 const getAdminReply = (root: MessageDto) =>
    messages
      .filter(m => m.parentMessageId === root.messageId && m.isSentByMe)
      .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())[0];

  const hasAdminReply = (root: MessageDto) => Boolean(getAdminReply(root));

  const getReplies = (rootId: number) => messages .filter(m => m.parentMessageId === rootId) .sort((a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime());

  const clientRoots = useMemo(() => {
    // Filter root messages (no parent) that are not sent by the current user
    const roots = messages.filter(
      (m) => (m.parentMessageId ?? 0) === 0 && !m.isSentByMe
    );

    const q = search.trim().toLowerCase();
    const filteredByText = q
      ? roots.filter(
          m =>
            (m.subject || '').toLowerCase().includes(q) ||
            (m.body || '').toLowerCase().includes(q) ||
            (m.senderName || '').toLowerCase().includes(q)
        )
      : roots;

    return showOnlyUnreplied
      ? filteredByText.filter(root => !hasAdminReply(root))
      : filteredByText;
  }, [messages, search, showOnlyUnreplied]);


  const fmt = (iso?: string) =>
    iso
      ? `${new Date(iso).toLocaleDateString()} ${new Date(iso).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })}`
      : '—';

  const openReply = (messageId: number) => {
    setReply(prev => ({
      ...prev,
      [messageId]: {
        open: true,
        body: prev[messageId]?.body || '',
        sending: false,
        error: undefined,
      },
    }));
  };

  const closeReply = (messageId: number) => {
    setReply(prev => ({
      ...prev,
      [messageId]: { open: false, body: '', sending: false, error: undefined },
    }));
  };

  const updateReplyBody = (messageId: number, body: string) => {
    if (body.length > 1000) return;
    setReply(prev => ({
      ...prev,
      [messageId]: { ...(prev[messageId] || { open: true, sending: false }), body },
    }));
  };

  const sendReply = async (parentMessageId: number) => {
    const st = reply[parentMessageId] || { body: '' };
    const trimmed = st.body.trim();
    if (!trimmed) {
      setReply(prev => ({ ...prev, [parentMessageId]: { ...st, error: 'Please enter a message.' } }));
      return;
    }

    if (trimmed.length < 3) {
      setReply(prev => ({
        ...prev,
        [parentMessageId]: {
          ...st,
          error: 'Message is too short (min 3 characters).',
        },
      }));
      return;
    }

    try {
      setReply(prev => ({ ...prev, [parentMessageId]: { ...st, sending: true, error: undefined } }));
      await messageApi.reply({
        parentMessageId,
        body: st.body.trim(),
      });
      closeReply(parentMessageId);
      await load();
      flashInfo('Reply sent!');
    } catch (err) {
      const msg = getAxiosErrorMessage(err, 'Failed to send reply');
      setReply(prev => ({
        ...prev,
        [parentMessageId]: { ...st, sending: false, error: msg },
      }));
      console.error('AdminMessages.sendReply error:', err); // client-side logging
      // Server-side logging should occur in your API controller/service:
    }
  };

  const toggleViewReplies = (rootId: number) => { setViewReplies((prev: ViewRepliesState) => ({ ...prev, [rootId]: !prev[rootId], })); };
  const goBack = () => navigate('/admin');

  if (loading) {
    return <>Loading messages…</>;
  }

  return (
    <div className="container my-5" style={{ maxWidth: 1000 }}>
      <h2>Admin Messages</h2>
      <div className="mb-3">
              <button className="btn btn-outline-secondary" onClick={goBack}>
                  ← Back to Dashboard
        </button>
        <button className="btn btn-outline-primary" onClick={load}>
          Refresh
        </button>
      </div>

      {/* Client-side content filtering controls */}
      <div className="card mb-3">
        <div className="card-body d-flex flex-column flex-md-row gap-3 align-items-md-center">
          <div className="flex-grow-1">
            <label htmlFor="search" className="form-label fw-semibold mb-1">
              Filter by subject, body, or sender
            </label>
            <input
              id="search"
              className="form-control"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Start typing to filter…"
              maxLength={100}
            />
          </div>
          <div className="form-check mt-2">
            <input
              id="onlyUnreplied"
              className="form-check-input"
              type="checkbox"
              checked={showOnlyUnreplied}
              onChange={e => setShowOnlyUnreplied(e.target.checked)}
            />
            <label htmlFor="onlyUnreplied" className="form-check-label">
              Show only unreplied
            </label>
          </div>
          <div className="text-muted small">
            {clientRoots.length} result{clientRoots.length === 1 ? '' : 's'}
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {info && <div className="alert alert-success">{info}</div>}

      {clientRoots.length === 0 ? (
        <div className="alert alert-info">No messages found.</div>
      ) : (
        <div className="table-responsive">
          <table className="table table-bordered align-middle">
            <thead className="table-light">
              <tr>
                <th>Date &amp; Time Sent</th>
                <th>Subject</th>
                <th>Body</th>
                <th style={{ minWidth: 260 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {clientRoots.map(root => {
                const showReply = !!reply[root.messageId]?.open;
                const adminReply = getAdminReply(root);
                const replies = getReplies(root.messageId);
                const viewing = !!viewReplies[root.messageId];

                return (
                  <React.Fragment key={root.messageId}>
                    {/* ROOT ROW */}
                    <tr>
                      <td className="text-nowrap">{fmt(root.sentAt)}</td>
                      <td>{root.subject || <span className="text-muted">(No subject)</span>}</td>
                      <td>
                        <div style={{ whiteSpace: 'pre-wrap' }}>{root.body}</div>
                      </td>
                      <td>
                        <div className="d-flex flex-column gap-2">
                          <div className="d-flex flex-wrap gap-2">
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              onClick={() => openReply(root.messageId)}
                              disabled={!!adminReply}
                              aria-expanded={showReply}
                              aria-controls={`reply_${root.messageId}`}
                            >
                              Reply
                            </button>

                            <button
                              type="button"
                              className="btn btn-outline-secondary btn-sm"
                              onClick={() => toggleViewReplies(root.messageId)}
                              aria-expanded={viewing}
                              aria-controls={`replies_${root.messageId}`}
                              disabled={replies.length === 0}
                              title={replies.length === 0 ? 'No replies yet' : 'View reply'}
                            >
                              {viewing ? 'Hide Reply' : 'View Reply'}
                            </button>

                            {adminReply && (
                              <span className="small text-success d-flex flex-column">
                                <span>You have replied</span>
                                <span className="text-muted">{fmt(adminReply.sentAt)}</span>
                              </span>
                            )}
                          </div>

                          {/* INLINE REPLIES IN ACTIONS COLUMN */}
                          {viewing && replies.length > 0 && (
                            <div
                              id={`replies_${root.messageId}`}
                              className="border rounded p-2 bg-white"
                              style={{ maxHeight: 240, overflow: 'auto' }}
                            >
                              {replies.map(rep => (
                                <div key={rep.messageId} className="mb-2">
                                  <div className="d-flex justify-content-between">
                                    <div>
                                      <span className={`badge ${rep.isSentByMe ? 'bg-primary' : 'bg-secondary'}`}>
                                        {rep.isSentByMe ? 'Admin' : 'Client'}
                                      </span>
                                      {rep.senderName && <span className="ms-2">{rep.senderName}</span>}
                                    </div>
                                    <small className="text-muted">{fmt(rep.sentAt)}</small>
                                  </div>
                                  <div style={{ whiteSpace: 'pre-wrap' }} className="mt-1">
                                    {rep.body}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>

                    {/* REPLY FORM ROW */}
                    {showReply && (
                      <tr id={`reply_${root.messageId}`}>
                        <td colSpan={4}>
                          <form
                            className="card card-body bg-light"
                            onSubmit={e => {
                              e.preventDefault();
                              sendReply(root.messageId);
                            }}
                            noValidate
                          >
                            <label className="form-label fw-semibold mb-2">
                              Your reply to {root.senderName || 'Client'}
                            </label>
                            <textarea
                              className={`form-control mb-2 ${
                                reply[root.messageId]?.error ? 'is-invalid' : ''
                              }`}
                              style={{ minHeight: 120 }}
                              value={reply[root.messageId]?.body || ''}
                              onChange={e => updateReplyBody(root.messageId, e.target.value)}
                              placeholder="Type your reply here…"
                              disabled={reply[root.messageId]?.sending}
                              maxLength={1000}
                              required
                              aria-required="true"
                            />
                            {reply[root.messageId]?.error && (
                              <div className="invalid-feedback d-block">
                                {reply[root.messageId]?.error}
                              </div>
                            )}
                            <div className="d-flex gap-2">
                              <button
                                className="btn btn-primary"
                                type="submit"
                                disabled={reply[root.messageId]?.sending}
                              >
                                {reply[root.messageId]?.sending ? 'Sending…' : 'Send Reply'}
                              </button>
                              <button
                                className="btn btn-outline-secondary"
                                type="button"
                                onClick={() => closeReply(root.messageId)}
                                disabled={reply[root.messageId]?.sending}
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}