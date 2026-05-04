import React, { useEffect, useMemo, useState } from 'react';
import { messageApi, getAxiosErrorMessage } from '../../services/api';
import { useNavigate } from 'react-router-dom';
import { MessageDto } from '@/services/types';


type ViewState = { [messageId: number]: boolean // Tracks whether replies are visible for a message
};

export default function ClientMessages() {
  // Data state
  const [messages, setMessages] = useState<MessageDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [info, setInfo] = useState<string>();

  // UI state
  const [viewReplyOpen, setViewReplyOpen] = useState<ViewState>({});
  const [showSendForm, setShowSendForm] = useState(false);
  const [sendSubject, setSendSubject] = useState('');
  const [sendBody, setSendBody] = useState('');
  const [sending, setSending] = useState(false);

  // Field-level validation
  const [subjectTouched, setSubjectTouched] = useState(false);
  const [bodyTouched, setBodyTouched] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [onlyWithNewReplies, setOnlyWithNewReplies] = useState(false);

  const navigate = useNavigate();

  // Helper to show info message briefly
  const flashInfo = (msg: string, ms = 3000) => {
    setInfo(msg);
    window.setTimeout(() => setInfo(undefined), ms);
  };

  // Load message from API
  const load = async () => {
    try {
      setLoading(true);
      setError(undefined);
      setInfo(undefined);

      const data = await messageApi.list();
      setMessages(data);

    } catch (err: unknown) {
      const status = (err as any)?.response?.status;
      const errorMessage = getAxiosErrorMessage(err, 'Failed to load messages');
      setError(errorMessage);
      console.error('ClientMessages.load error:', err);

      if (status === 401 || status === 403) {
        navigate(`/login?returnTo=${encodeURIComponent('/client/messages')}`);
      }

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Map replies by parentId
  const repliesByParent = useMemo(() => {
    const map = new Map<number, MessageDto[]>();

    for (const message of messages) {
      const parentId = message.parentMessageId ?? 0;

      if (parentId > 0) {
        if (!map.has(parentId)) {
          map.set(parentId, []);
        }
        map.get(parentId)!.push(message);
      }
    }

    // Sort replies by sent date
    for (const replyList of map.values()) {
      replyList.sort(
        (a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime()
      );
    }

    return map;
  }, [messages]);

  // Root messages sent by the client (hide replies)
  const clientRoots = useMemo(() => {
    const roots = messages.filter(
      m => (!m.parentMessageId || m.parentMessageId === 0) && m.isSentByMe
    );

    const q = search.trim().toLowerCase();
    const filtered = q
      ? roots.filter(
          m =>
            (m.subject || '').toLowerCase().includes(q) ||
            (m.body || '').toLowerCase().includes(q) ||
            (m.receiverName || '').toLowerCase().includes(q)
        )
      : roots;

    if (!onlyWithNewReplies) return filtered;

    // Inline and safe: no closure issues, repliesByParent in deps
    return filtered.filter(root => {
      const replies = repliesByParent.get(root.messageId) || [];
      return replies.some(r => r && r.isSentByMe === false && r.isSeen === false);
    });
  }, [messages, search, onlyWithNewReplies, repliesByParent]);

  const fmt = (iso?: string) =>
    iso
      ? `${new Date(iso).toLocaleDateString()} ${new Date(iso).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })}`
      : '—';

  // Get the most recent admin reply for a given root message
  const getMostRecentAdminReply = (root: MessageDto) => {
    const replies = repliesByParent.get(root.messageId) || [];

    // Filter admin replies (isSentByMe === false)
    const adminReplies = replies.filter(r => r && r.isSentByMe === false);
    // Prefer admin replies; fallback to all replies
    const pool = adminReplies.length ? adminReplies : replies;
    return pool.length ? pool[pool.length - 1] : undefined;
  };

  const hasUnseenAdminReply = (root: MessageDto) => {
    const replies = repliesByParent.get(root.messageId) || [];
    return replies.some(r => r && r.isSentByMe === false && r.isSeen === false);
  };


  // Toggle view; when opening, mark ALL unseen admin replies as seen (optimistic + reload)
  const toggleViewReply = async (parentId: number) => {
    const willOpen = !viewReplyOpen[parentId];
    setViewReplyOpen(prev => ({ ...prev, [parentId]: willOpen }));
    if (!willOpen) return;

    const replies = repliesByParent.get(parentId) || [];
    const unseenAdminReplies = replies.filter(
      r => r.isSentByMe === false && r.isSeen === false
    );
    if (unseenAdminReplies.length === 0) return;

    // Optimistic update
    setMessages(prev =>
      prev.map(m =>
        unseenAdminReplies.some(r => r.messageId === m.messageId) ? { ...m, isSeen: true } : m
      )
    );

    try {
      await Promise.all(
        unseenAdminReplies.map(r => messageApi.markSeen(r.messageId))
      );
      await load();
    } catch (err) {
      console.error('ClientMessages.markSeen error:', err);
    }
  };

  const goBack = () => navigate('/client');

  // Validation configuration
  const SUBJECT_MIN = 3;
  const SUBJECT_MAX = 100;
  const BODY_MIN = 3;
  const BODY_MAX = 1000;

  /**
   * Trim inputs live but preserve cursor experience:
   * - On change: trim leading spaces only
   * - On submit: full trim
   */
  const onSubjectChange = (value: string) => {
    if (!subjectTouched) setSubjectTouched(true);
    setSendSubject(value.replace(/^\s+/, '')); // Remove leading spaces
  };

  const onBodyChange = (value: string) => {
    if (!bodyTouched) setBodyTouched(true);
    setSendBody(value.replace(/^\s+/, ''));
  };

  // Compute trimmed lengths
  const subjectLen = sendSubject.trim().length;
  const bodyLen = sendBody.trim().length;

  /**
   * Client-side validation for send form
   */
  const subjectError =
    subjectTouched && subjectLen === 0
      ? 'Subject is required.'
      : subjectTouched && subjectLen < SUBJECT_MIN
      ? `Subject is too short (min ${SUBJECT_MIN} characters).`
      : subjectLen > SUBJECT_MAX
      ? `Subject is too long (max ${SUBJECT_MAX} characters).`
      : undefined;

  const bodyError =
    bodyTouched && bodyLen === 0
      ? 'Message is required.'
      : bodyTouched && bodyLen < BODY_MIN
      ? `Message is too short (min ${BODY_MIN} characters).`
      : bodyLen > BODY_MAX
      ? `Message is too long (max ${BODY_MAX} characters).`
      : undefined;


    // Determine if form can be submitted
    const canSend = useMemo(() => {
      const subjectValid = subjectLen >= SUBJECT_MIN && subjectLen <= SUBJECT_MAX;
      const bodyValid = bodyLen >= BODY_MIN && bodyLen <= BODY_MAX;
      return subjectValid && bodyValid && !sending;
    }, [subjectLen, bodyLen, sending]);

    // Simple send throttle: one send per 2 seconds
    const [lastSendAt, setLastSendAt] = useState(0);
    const SEND_THROTTLE_MS = 2000;

    // Handle message submission
    const handleSendMessage = async (e: React.FormEvent) => {
      e.preventDefault();

      setError(undefined);
      setInfo(undefined);
      setSubjectTouched(true);
      setBodyTouched(true);

    // Full trim before validation
    const trimmedSubject = sendSubject.trim();
    const trimmedBody = sendBody.trim();
    
    // Throttle check
    const now = Date.now();
    if (lastSendAt > 0 && now - lastSendAt < SEND_THROTTLE_MS) {
      const remaining = Math.ceil((SEND_THROTTLE_MS - (now - lastSendAt)) / 1000);
      setError(`Please wait ${remaining} second(s) before sending another message.`);
      return;
    }

    // Validate input lengths
    const subjectValid =
      trimmedSubject.length >= SUBJECT_MIN && trimmedSubject.length <= SUBJECT_MAX;
    const bodyValid =
      trimmedBody.length >= BODY_MIN && trimmedBody.length <= BODY_MAX;

    if (!subjectValid || !bodyValid) {
      setError('Please fix the highlighted fields before sending.');
      return;
    }

    setSending(true);

    try {
      await messageApi.send({
        subject: trimmedSubject,
        body: trimmedBody,
      });

      // Update lastSendAt only after successful send
      setLastSendAt(now);

      setShowSendForm(false);
      setSendSubject('');
      setSendBody('');
      setSubjectTouched(false);
      setBodyTouched(false);

      await load();
      flashInfo('Your message has been sent.');
    } catch (err) {
      const msg = getAxiosErrorMessage(err, 'Failed to send message');
      setError(msg);
      console.error('ClientMessages.send error:', err);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
  return <>Loading messages…</>;
  }

  return (
  <div className="client-background">  
    <div className="container my-5" style={{ maxWidth: 1000 }}>
      <h2>Your Messages</h2>

        <div className="d-flex flex-column flex-md-row gap-3 mb-4" style={{ maxWidth: 700 }}>
        <button className="btn btn-secondary btn-lg w-100" onClick={goBack}>
          Back to Dashboard
        </button>

        <button className="btn btn-outline-primary btn-lg w-100" onClick={load}>
          Refresh
        </button>

        <button
          className="btn btn-success btn-lg w-100"
          onClick={() => {
            setShowSendForm(v => !v);
            if (!showSendForm) {
              setSendSubject('');
              setSendBody('');
              setSubjectTouched(false);
              setBodyTouched(false);
              setError(undefined);
              setInfo(undefined);
            }
          }}
          aria-expanded={showSendForm}
          aria-controls="sendForm"
        >
          {showSendForm ? 'Cancel' : 'Send Message'}
        </button>
      </div>

      {/* Client-side content filtering controls */}
      <div className="card mb-4 client-card-gradient">
        <div className="card-body d-flex flex-column flex-md-row gap-3 align-items-md-center">
          <div className="flex-grow-1">
            <label htmlFor="search" className="form-label fw-semibold mb-1 text-size">
              Filter by subject, body, or recipient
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
              id="onlyNew"
              className="form-check-input"
              type="checkbox"
              checked={onlyWithNewReplies}
              onChange={e => setOnlyWithNewReplies(e.target.checked)}
            />
            <label htmlFor="onlyNew" className="form-check-label text-size">
              Only conversations with new replies
            </label>
          </div>
          <div className="text-muted small">
            {clientRoots.length} result{clientRoots.length === 1 ? '' : 's'}
          </div>
        </div>
      </div>

      {/* Forms + validation + feedback */}
      {showSendForm && (
        <form id="sendForm" className="card shadow-sm mb-4" onSubmit={handleSendMessage} noValidate>
          <div className="card-body client-card-gradient">
            <h2 className="h4 fw-semibold mb-3">Send a Message to Admin</h2>
            <div className="mb-3">
              <label className="form-label fw-semibold fs-5" htmlFor="subject">Subject</label>
              <input
                id="subject"
                className={`form-control form-control-lg ${subjectError ? 'is-invalid' : ''}`}
                value={sendSubject}
                onChange={e => {
                  if (!subjectTouched) setSubjectTouched(true);
                  setSendSubject(e.target.value.replace(/^\s+/, ''));
                }}
                onBlur={() => setSubjectTouched(true)}
                required
                disabled={sending}
                maxLength={SUBJECT_MAX}
                aria-required="true"
                aria-invalid={!!subjectError}
                aria-describedby="subjectHelp subjectError"
              />
              <div id="subjectHelp" className="form-text">
                {subjectLen}/{SUBJECT_MAX} characters
              </div>
              {subjectError && <div id="subjectError" className="invalid-feedback d-block">{subjectError}</div>}
            </div>
            <div className="mb-3">
              <label className="form-label fw-semibold fs-5" htmlFor="body">Message Body</label>
              <textarea
                id="body"
                className={`form-control form-control-lg ${bodyError ? 'is-invalid' : ''}`}
                style={{ minHeight: 120 }}
                value={sendBody}
                onChange={e => {
                  if (!bodyTouched) setBodyTouched(true);
                  setSendBody(e.target.value.replace(/^\s+/, ''));
                }}
                onBlur={() => setBodyTouched(true)}
                required
                disabled={sending}
                maxLength={BODY_MAX}
                aria-required="true"
                aria-invalid={!!bodyError}
                aria-describedby="bodyHelp bodyError"
              />
              <div id="bodyHelp" className="form-text">
                {bodyLen}/{BODY_MAX} characters
              </div>
              {bodyError && <div id="bodyError" className="invalid-feedback d-block">{bodyError}</div>}
            </div>
            <button type="submit" className="btn btn-primary btn-lg" disabled={!canSend}>
              {sending ? 'Sending…' : 'Send'}
            </button>
          </div>
        </form>
      )}

      {error && <div className="alert alert-danger fs-6" role="alert">{error}</div>}
      {info && <div className="alert alert-success fs-6" role="alert">{info}</div>}

      <h2 className="h4 fw-semibold mt-4 mb-2" >Message History</h2>
      <div className="card shadow-sm client-card-gradient table-readable">
        <div className="card-body">
          {clientRoots.length === 0 ? (
            <p className="fs-5 text-secondary text-center my-4">No messages yet.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-hover align-middle fs-6">
                <thead className="table-light">
                  <tr>
                    <th scope="col">Date &amp; Time Sent</th>
                    <th scope="col">Subject</th>
                    <th scope="col">Message Body</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {clientRoots.map(root => {
                    const showView = !!viewReplyOpen[root.messageId];
                    const mostRecentAdminReply = getMostRecentAdminReply(root);
                    const hasNew = hasUnseenAdminReply(root);

                    // Prefer explicit admin replies, fall back to any latest reply
                    const displayReply = mostRecentAdminReply;

                    // Resolve admin identity fields from MessageDto. Adjust property names if needed.
                    const adminName = displayReply?.senderName || 'Admin';
                    const adminEmail =
                      (displayReply as any)?.senderEmail ||
                      (displayReply as any)?.senderUserEmail ||
                      ''; // change if your DTO uses a different property

                    return (
                      <React.Fragment key={root.messageId}>
                        <tr className={showView ? 'table-active' : ''}>
                          <td className="text-nowrap text-size">{fmt(root.sentAt)}</td>
                          <td>{root.subject || '(No subject)'}</td>
                          <td>
                            <div style={{ whiteSpace: 'pre-wrap' }}>{root.body}</div>
                          </td>
                          <td>
                            <button
                              type="button"
                              className={`btn btn-lg ${hasNew ? 'btn-primary' : 'btn-outline-primary'}`}
                              onClick={() => toggleViewReply(root.messageId)}
                              aria-expanded={showView}
                              aria-controls={`reply_${root.messageId}`}
                            >
                              {showView ? 'Hide Reply' : 'View Reply'}
                              {hasNew && <span className="badge bg-warning text-dark ms-2">New</span>}
                            </button>
                          </td>
                        </tr>
                        {showView && (
                          <tr id={`reply_${root.messageId}`}>
                            <td colSpan={4}>
                              {displayReply ? (
                                <div className="p-3 bg-light border rounded">
                                  <div className="d-flex justify-content-between align-items-start mb-1">
                                    <div>
                                      <span className="badge bg-primary me-2">Admin</span>
                                      <span className="fw-semibold">{adminName}</span>
                                      {adminEmail && (
                                        <span className="text-muted ms-2">({adminEmail})</span>
                                      )}
                                    </div>
                                    <div className="text-muted small">
                                      {fmt(displayReply.sentAt)}
                                    </div>
                                  </div>
                                  {displayReply.subject && (
                                    <div className="fw-semibold mb-1">
                                      {displayReply.subject}
                                    </div>
                                  )}
                                  <div style={{ whiteSpace: 'pre-wrap' }}>
                                    {displayReply.body}
                                  </div>
                                </div>
                              ) : (
                                <div className="text-muted">No reply yet.</div>
                              )}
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
      </div>
    </div>
  </div>
  );
}
