'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition } from 'react';
import {
  ArrowLeft, Ban, CornerUpLeft, Flag, Lock, LockOpen, MessageCirclePlus, MessagesSquare, Pencil, Search, SendHorizontal, ShieldCheck, Trash2, Users, X,
} from 'lucide-react';
import { CHAT_MESSAGE_MAX, type ChatContact, type ChatDetail, type ChatMessageView, type ChatPage, type ChatSummary } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import {
  chatContactsAction, chatDeleteAction, chatEditAction, chatLatestAction, chatListAction, chatOlderAction, chatOpenDirectAction, chatReadAction,
  chatReportAction, chatSendAction, chatSettingsAction,
} from '@/app/(student)/chat/actions';

const POLL_MS = 4000;
const LIST_POLL_MS = 12000;
const TZ = 'Asia/Tashkent';

const dayKey = (iso: string) => new Date(new Date(iso).getTime() + 5 * 3600_000).toISOString().slice(0, 10);
const hhmm = (iso: string) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

const HUES = ['bg-sky-500', 'bg-violet-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500', 'bg-indigo-500', 'bg-teal-500', 'bg-fuchsia-500'];
function Avatar({ name, id, group, size = 'md' }: { name: string; id: string; group?: boolean; size?: 'sm' | 'md' }) {
  const hue = HUES[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % HUES.length];
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?';
  return (
    <span aria-hidden className={cn('grid shrink-0 place-items-center rounded-full font-semibold text-white', hue, size === 'sm' ? 'size-8 text-xs' : 'size-11 text-sm')}>
      {group ? <Users className={size === 'sm' ? 'size-4' : 'size-5'} /> : initials}
    </span>
  );
}

function useErrText() {
  const { t } = useI18n();
  return (code: string) => (t.errors as Record<string, string>)[code] ?? t.errors.unknown;
}

/* ============================================================ list */

function ChatList({ list, activeId, onNew }: { list: ChatSummary[]; activeId?: string; onNew: () => void }) {
  const { t } = useI18n();
  const c = t.chat;
  const [q, setQ] = useState('');
  const today = dayKey(new Date().toISOString());
  const shown = q.trim() ? list.filter((x) => x.title.toLowerCase().includes(q.trim().toLowerCase())) : list;
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 p-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={c.search} aria-label={c.search} className="h-10 w-full rounded-xl border border-line bg-surface-solid pl-9 pr-3 text-sm outline-none focus:border-brand/60" data-testid="chat-search" />
        </div>
        <button type="button" onClick={onNew} title={c.newChat} aria-label={c.newChat} className="grid size-10 place-items-center rounded-xl bg-brand-gradient text-white shadow-md shadow-brand/20" data-testid="chat-new">
          <MessageCirclePlus className="size-5" aria-hidden />
        </button>
      </div>
      <ul className="flex-1 overflow-y-auto px-2 pb-2" data-testid="chat-list">
        {shown.length === 0 && <li className="px-3 py-8 text-center text-sm text-ink-faint">{c.empty}</li>}
        {shown.map((x) => (
          <li key={x.id}>
            <Link
              href={`/chat/${x.id}`}
              aria-current={x.id === activeId ? 'page' : undefined}
              className={cn('flex items-center gap-3 rounded-2xl px-3 py-2.5 text-ink transition-colors', x.id === activeId ? 'bg-brand/10' : 'hover:bg-surface-muted')}
              data-testid="chat-item"
              data-type={x.type}
              data-title={x.title}
            >
              <Avatar name={x.title} id={x.id} group={x.type === 'CLASS'} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className={cn('truncate text-sm', x.unread ? 'font-bold' : 'font-semibold')}>{x.title}</span>
                  {x.last && <span className="ml-auto shrink-0 text-[11px] text-ink-faint">{dayKey(x.last.createdAt) === today ? hhmm(x.last.createdAt) : dayKey(x.last.createdAt).slice(5).split('-').reverse().join('.')}</span>}
                </span>
                <span className="flex items-center gap-2">
                  <span className={cn('truncate text-xs', x.unread ? 'text-ink' : 'text-ink-faint')}>
                    {x.last ? `${x.last.mine ? `${c.you}: ` : x.type === 'CLASS' ? `${x.last.senderName.split(' ')[0]}: ` : ''}${x.last.body ?? c.deleted}` : x.type === 'CLASS' ? c.classChat : x.peer ? c.kinds[x.peer.kind] : ''}
                  </span>
                  {x.unread > 0 && (
                    <span className="ml-auto grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-white" data-testid="chat-unread">
                      {x.unread > 99 ? '99+' : x.unread}
                    </span>
                  )}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Contacts({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const c = t.chat;
  const router = useRouter();
  const err = useErrText();
  const [q, setQ] = useState('');
  const [items, setItems] = useState<ChatContact[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const search = (term: string) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const r = await chatContactsAction(term);
      if (r.ok) setItems(r.data);
      else setError(r.error);
    }, 250);
  };
  useEffect(() => {
    search('');
    return () => clearTimeout(timer.current);
  }, []);

  return (
    <div className="flex h-full flex-col" data-testid="chat-contacts">
      <div className="flex items-center gap-2 p-3">
        <button type="button" onClick={onClose} aria-label={c.cancel} className="grid size-10 place-items-center rounded-xl text-ink-soft hover:bg-surface-muted">
          <ArrowLeft className="size-5" aria-hidden />
        </button>
        <h2 className="font-display text-base font-bold">{c.contacts.title}</h2>
      </div>
      <div className="px-3">
        <input
          type="search"
          autoFocus
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            search(e.target.value);
          }}
          placeholder={c.contacts.search}
          className="h-10 w-full rounded-xl border border-line bg-surface-solid px-3 text-sm outline-none focus:border-brand/60"
          data-testid="contact-search"
        />
      </div>
      {error && <p className="px-4 pt-2 text-sm text-danger">{err(error)}</p>}
      <ul className="mt-2 flex-1 overflow-y-auto px-2 pb-2">
        {items?.length === 0 && <li className="px-3 py-8 text-center text-sm text-ink-faint">{c.contacts.empty}</li>}
        {items?.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await chatOpenDirectAction(p.id);
                  if (!r.ok) return setError(r.error);
                  onClose();
                  router.push(`/chat/${r.data.id}`);
                })
              }
              className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-ink hover:bg-surface-muted"
              data-testid="contact"
              data-name={p.name}
            >
              <Avatar name={p.name} id={p.id} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{p.name}</span>
                <span className="block truncate text-xs text-ink-faint">
                  {c.kinds[p.kind]}
                  {p.className ? ` · ${p.className}` : ''}
                </span>
              </span>
              <span className="text-xs font-semibold text-brand">{c.contacts.start}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ============================================================ thread */

function merge(base: ChatMessageView[], incoming: ChatMessageView[]) {
  const map = new Map(base.map((m) => [m.id, m]));
  for (const m of incoming) map.set(m.id, m);
  return [...map.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

function Message({
  m, showName, group, onReply, onEdit, onChanged,
}: {
  m: ChatMessageView;
  showName: boolean;
  group: boolean;
  onReply: () => void;
  onEdit: () => void;
  onChanged: (m: ChatMessageView) => void;
}) {
  const { t } = useI18n();
  const c = t.chat;
  const err = useErrText();
  const [note, setNote] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const act = 'grid size-7 place-items-center rounded-lg text-ink-soft hover:bg-surface-muted hover:text-ink';
  return (
    <li className={cn('group flex gap-2', m.mine ? 'flex-row-reverse' : 'flex-row')} data-testid="msg" data-mine={m.mine} data-id={m.id}>
      {group && !m.mine && <span className="mt-auto">{showName ? <Avatar name={m.sender.name} id={m.sender.id} size="sm" /> : <span className="block w-8" />}</span>}
      <div className={cn('flex max-w-[min(36rem,80%)] flex-col', m.mine ? 'items-end' : 'items-start')}>
        {showName && group && !m.mine && (
          <span className="mb-0.5 ml-1 flex items-center gap-1 text-xs font-semibold text-ink-soft">
            {m.sender.name}
            {m.sender.staff && <ShieldCheck className="size-3.5 text-brand" aria-label={c.staff} />}
          </span>
        )}
        <div
          className={cn(
            'relative rounded-2xl px-3.5 py-2 text-sm shadow-sm',
            m.deleted ? 'border border-dashed border-line bg-transparent italic text-ink-faint' : m.mine ? 'rounded-br-md bg-brand-gradient text-white' : 'glass rounded-bl-md border border-line',
          )}
        >
          {m.replyTo && !m.deleted && (
            <div className={cn('mb-1.5 border-l-2 pl-2 text-xs', m.mine ? 'border-white/60 text-white/85' : 'border-brand/60 text-ink-soft')} data-testid="msg-reply">
              <b>{m.replyTo.senderName}</b>
              <p className="line-clamp-2">{m.replyTo.body ?? c.deleted}</p>
            </div>
          )}
          <p className="whitespace-pre-wrap break-words" data-testid="msg-body">
            {m.body ?? c.deleted}
          </p>
          <span className={cn('mt-0.5 block text-right text-[10px]', m.mine && !m.deleted ? 'text-white/75' : 'text-ink-faint')}>
            {m.editedAt && !m.deleted ? `${c.edited} · ` : ''}
            {hhmm(m.createdAt)}
          </span>
        </div>
        {note && <span className="mt-1 text-xs text-ink-soft" role="status">{note}</span>}
      </div>
      {!m.deleted && (
        <div className="flex items-center gap-0.5 self-center opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-70" data-testid="msg-actions">
          <button type="button" className={act} onClick={onReply} aria-label={c.reply} title={c.reply} data-testid="msg-reply-btn">
            <CornerUpLeft className="size-4" aria-hidden />
          </button>
          {m.canEdit && (
            <button type="button" className={act} onClick={onEdit} aria-label={c.edit} title={c.edit} data-testid="msg-edit">
              <Pencil className="size-4" aria-hidden />
            </button>
          )}
          {m.canDelete && (
            <button
              type="button"
              className={act}
              disabled={pending}
              aria-label={c.delete}
              title={c.delete}
              data-testid="msg-delete"
              onClick={() => {
                if (!window.confirm(c.confirmDelete)) return;
                start(async () => {
                  const r = await chatDeleteAction(m.id);
                  if (r.ok) onChanged({ ...m, deleted: true, body: null, canEdit: false, canDelete: false });
                  else setNote(err(r.error));
                });
              }}
            >
              <Trash2 className="size-4" aria-hidden />
            </button>
          )}
          {!m.mine && (
            <button
              type="button"
              className={act}
              disabled={pending}
              aria-label={c.report}
              title={c.report}
              data-testid="msg-report"
              onClick={() => {
                const reason = window.prompt(c.reportPrompt, '');
                if (reason === null) return;
                start(async () => {
                  const r = await chatReportAction(m.id, reason.slice(0, 300));
                  setNote(r.ok ? c.reported : err(r.error));
                });
              }}
            >
              <Flag className="size-4" aria-hidden />
            </button>
          )}
        </div>
      )}
    </li>
  );
}

function Thread({ detail: initialDetail, page }: { detail: ChatDetail; page: ChatPage }) {
  const { t } = useI18n();
  const c = t.chat;
  const err = useErrText();
  const router = useRouter();
  const [detail, setDetail] = useState(initialDetail);
  const [messages, setMessages] = useState(page.messages);
  const [hasMore, setHasMore] = useState(page.hasMore);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessageView | null>(null);
  const [editing, setEditing] = useState<ChatMessageView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showMembers, setShowMembers] = useState(false);
  const [sending, startSend] = useTransition();
  const [busy, startBusy] = useTransition();
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const stick = useRef(true);
  const restore = useRef<number | null>(null);
  // The first unread message when the chat was opened (for the "new messages" line).
  const [firstUnread] = useState(() => {
    const others = page.messages.filter((m) => !m.mine);
    return initialDetail.unread > 0 ? others[Math.max(0, others.length - initialDetail.unread)]?.id ?? null : null;
  });
  const group = detail.type === 'CLASS';
  const lastId = messages.at(-1)?.id;

  // Keep the view pinned to the bottom unless the reader scrolled up; keep position when older messages load.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    if (restore.current !== null) {
      el.scrollTop = el.scrollHeight - restore.current;
      restore.current = null;
    } else if (stick.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  // Poll the newest page (new messages, edits and deletions) and mark as read while visible.
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      if (document.hidden) return;
      const r = await chatLatestAction(detail.id);
      if (!alive || !r.ok) return;
      setMessages((cur) => merge(cur, r.data.messages));
    };
    const id = setInterval(tick, POLL_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [detail.id]);
  useEffect(() => {
    if (lastId && !document.hidden) void chatReadAction(detail.id);
  }, [detail.id, lastId]);

  const send = () => {
    const body = text;
    if (!body.trim()) return;
    setError(null);
    startSend(async () => {
      if (editing) {
        const r = await chatEditAction(editing.id, body);
        if (!r.ok) return setError(r.error);
        setMessages((cur) => merge(cur, [r.data]));
        setEditing(null);
        setText('');
        return;
      }
      const r = await chatSendAction(detail.id, body, replyTo?.id ?? null);
      if (!r.ok) return setError(r.error);
      stick.current = true;
      setMessages((cur) => merge(cur, [r.data]));
      setText('');
      setReplyTo(null);
      input.current?.focus();
    });
  };

  const settings = (patch: { locked?: boolean; blocked?: boolean }) =>
    startBusy(async () => {
      const r = await chatSettingsAction(detail.id, patch);
      if (r.ok) setDetail(r.data);
      else setError(r.error);
    });

  const subtitle = group ? fmt(c.members, { n: detail.memberCount }) : detail.peer ? c.kinds[detail.peer.kind] : c.direct;
  const blockedNote = detail.blockedByMe ? c.blockedByMe : detail.blockedByPeer ? c.blockedByPeer : detail.locked && !detail.canModerate ? c.lockedNote : null;

  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="chat-thread" data-id={detail.id}>
      <header className="flex items-center gap-3 border-b border-line px-3 py-2.5 sm:px-4">
        <Link href="/chat" aria-label={c.back} className="grid size-9 place-items-center rounded-xl text-ink-soft hover:bg-surface-muted lg:hidden">
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <Avatar name={detail.title} id={detail.id} group={group} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-base font-bold" data-testid="chat-title">{detail.title}</h2>
          <p className="flex items-center gap-1 truncate text-xs text-ink-faint">
            {detail.locked && <Lock className="size-3" aria-hidden />}
            {subtitle}
          </p>
        </div>
        {group && (
          <button type="button" onClick={() => setShowMembers((v) => !v)} aria-expanded={showMembers} aria-label={c.memberList} title={c.memberList} className="grid size-9 place-items-center rounded-xl text-ink-soft hover:bg-surface-muted" data-testid="chat-members">
            <Users className="size-5" aria-hidden />
          </button>
        )}
        {detail.canModerate && (
          <button type="button" disabled={busy} onClick={() => settings({ locked: !detail.locked })} className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-ink-soft hover:bg-surface-muted" data-testid="chat-lock">
            {detail.locked ? <LockOpen className="size-4" aria-hidden /> : <Lock className="size-4" aria-hidden />}
            <span className="hidden sm:inline">{detail.locked ? c.unlock : c.lock}</span>
          </button>
        )}
        {detail.type === 'DIRECT' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (!detail.blockedByMe && !window.confirm(c.confirmBlock)) return;
              settings({ blocked: !detail.blockedByMe });
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-ink-soft hover:bg-surface-muted hover:text-danger"
            data-testid="chat-block"
          >
            <Ban className="size-4" aria-hidden />
            <span className="hidden sm:inline">{detail.blockedByMe ? c.unblock : c.block}</span>
          </button>
        )}
      </header>
      {showMembers && (
        <ul className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto border-b border-line px-4 py-2.5" data-testid="member-list">
          {detail.members.map((p) => (
            <li key={p.id} className="flex items-center gap-1.5 rounded-full bg-surface-muted py-0.5 pl-0.5 pr-2.5 text-xs">
              <Avatar name={p.name} id={p.id} size="sm" />
              {p.name}
              {p.staff && <ShieldCheck className="size-3.5 text-brand" aria-label={c.staff} />}
            </li>
          ))}
        </ul>
      )}

      <div
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-5"
        data-testid="chat-scroll"
      >
        {hasMore && (
          <div className="mb-3 text-center">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                startBusy(async () => {
                  const first = messages[0];
                  if (!first) return;
                  const r = await chatOlderAction(detail.id, first.id);
                  if (!r.ok) return;
                  restore.current = (scroller.current?.scrollHeight ?? 0) - (scroller.current?.scrollTop ?? 0);
                  setHasMore(r.data.hasMore);
                  setMessages((cur) => merge(cur, r.data.messages));
                })
              }
              className="rounded-full bg-surface-muted px-3 py-1.5 text-xs font-semibold text-ink-soft hover:text-ink"
              data-testid="chat-older"
            >
              {c.loadOlder}
            </button>
          </div>
        )}
        {messages.length === 0 && (
          <div className="grid h-full place-items-center text-center">
            <div className="max-w-sm">
              <MessagesSquare className="mx-auto size-10 text-brand/60" aria-hidden />
              <p className="mt-3 text-sm text-ink-soft">{c.safety}</p>
            </div>
          </div>
        )}
        <ul className="space-y-1.5">
          {messages.map((m, i) => {
            const prev = messages[i - 1];
            const newDay = !prev || dayKey(prev.createdAt) !== dayKey(m.createdAt);
            const showName = newDay || prev?.sender.id !== m.sender.id;
            return (
              <MessageBlock key={m.id} newDay={newDay} unreadLine={m.id === firstUnread} iso={m.createdAt}>
                <Message
                  m={m}
                  group={group}
                  showName={showName}
                  onReply={() => {
                    setEditing(null);
                    setReplyTo(m);
                    input.current?.focus();
                  }}
                  onEdit={() => {
                    setReplyTo(null);
                    setEditing(m);
                    setText(m.body ?? '');
                    input.current?.focus();
                  }}
                  onChanged={(x) => setMessages((cur) => merge(cur, [x]))}
                />
              </MessageBlock>
            );
          })}
        </ul>
      </div>

      <footer className="border-t border-line p-3">
        {(replyTo || editing) && (
          <div className="mb-2 flex items-center gap-2 rounded-xl bg-brand/8 px-3 py-1.5 text-xs" data-testid="composer-context">
            {editing ? <Pencil className="size-3.5 text-brand" aria-hidden /> : <CornerUpLeft className="size-3.5 text-brand" aria-hidden />}
            <span className="min-w-0 flex-1 truncate">
              <b>{editing ? c.editing : fmt(c.replyingTo, { name: replyTo!.sender.name })}</b> · {(editing ?? replyTo)!.body}
            </span>
            <button
              type="button"
              aria-label={c.cancel}
              onClick={() => {
                if (editing) setText('');
                setEditing(null);
                setReplyTo(null);
              }}
              className="text-ink-soft hover:text-ink"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="mb-2 text-sm text-danger" data-testid="chat-error">
            {err(error)}
          </p>
        )}
        {!detail.canPost ? (
          <p className="rounded-xl bg-surface-muted px-3 py-2.5 text-center text-sm text-ink-soft" data-testid="chat-readonly">
            {blockedNote ?? c.lockedNote}
          </p>
        ) : (
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <textarea
              ref={input}
              rows={1}
              value={text}
              maxLength={CHAT_MESSAGE_MAX}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send();
                }
                if (e.key === 'Escape' && (editing || replyTo)) {
                  if (editing) setText('');
                  setEditing(null);
                  setReplyTo(null);
                }
              }}
              placeholder={c.composer}
              aria-label={c.composer}
              className="max-h-40 min-h-11 flex-1 resize-none rounded-2xl border border-line bg-surface-solid px-4 py-2.5 text-sm outline-none [field-sizing:content] focus:border-brand/60 focus:ring-2 focus:ring-brand/20"
              data-testid="composer"
            />
            <button type="submit" disabled={sending || !text.trim()} aria-label={editing ? c.save : c.send} className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-gradient text-white shadow-md shadow-brand/20 transition-opacity disabled:opacity-40" data-testid="send">
              {editing ? <Pencil className="size-5" aria-hidden /> : <SendHorizontal className="size-5" aria-hidden />}
            </button>
          </form>
        )}
        <p className="mt-1.5 hidden text-[11px] text-ink-faint sm:block">
          {c.hint}
          {text.length > CHAT_MESSAGE_MAX - 200 ? ` · ${text.length}/${CHAT_MESSAGE_MAX}` : ''}
        </p>
      </footer>
      <RefreshOnFocus onFocus={() => router.refresh()} />
    </div>
  );
}

function MessageBlock({ newDay, unreadLine, iso, children }: { newDay: boolean; unreadLine: boolean; iso: string; children: React.ReactNode }) {
  const { t } = useI18n();
  const c = t.chat;
  const now = new Date();
  const y = new Date(now);
  y.setDate(y.getDate() - 1);
  const label = dayKey(iso) === dayKey(now.toISOString()) ? c.today : dayKey(iso) === dayKey(y.toISOString()) ? c.yesterday : dayKey(iso).split('-').reverse().join('.');
  return (
    <>
      {newDay && (
        <li className="flex justify-center py-2" aria-hidden>
          <span className="rounded-full bg-surface-muted px-3 py-1 text-[11px] font-semibold text-ink-soft">{label}</span>
        </li>
      )}
      {unreadLine && (
        <li className="flex items-center gap-2 py-1 text-[11px] font-semibold text-brand" data-testid="unread-line">
          <span className="h-px flex-1 bg-brand/30" />
          {c.newMessages}
          <span className="h-px flex-1 bg-brand/30" />
        </li>
      )}
      {children}
    </>
  );
}

/** Re-reads the chat list and header when the tab comes back into view. */
function RefreshOnFocus({ onFocus }: { onFocus: () => void }) {
  const cb = useRef(onFocus);
  useLayoutEffect(() => {
    cb.current = onFocus;
  });
  useEffect(() => {
    const h = () => {
      if (!document.hidden) cb.current();
    };
    document.addEventListener('visibilitychange', h);
    return () => document.removeEventListener('visibilitychange', h);
  }, []);
  return null;
}

/* ============================================================ shell */

export function ChatApp({ list: initialList, detail, page }: { list: ChatSummary[]; detail?: ChatDetail; page?: ChatPage }) {
  const { t } = useI18n();
  const c = t.chat;
  const [list, setList] = useState(initialList);
  const [picking, setPicking] = useState(false);
  const [seen, setSeen] = useState(initialList);
  // A server refresh (navigation) brings a new list: adopt it.
  if (seen !== initialList) {
    setSeen(initialList);
    setList(initialList);
  }
  const shown = useMemo(() => list.map((x) => (x.id === detail?.id ? { ...x, unread: 0 } : x)), [list, detail?.id]);

  useEffect(() => {
    const id = setInterval(async () => {
      if (document.hidden) return;
      const r = await chatListAction();
      if (r.ok) setList(r.data);
    }, LIST_POLL_MS);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="glass flex h-[calc(100dvh-12.5rem)] min-h-[26rem] overflow-hidden rounded-3xl border border-line lg:h-[calc(100dvh-7.5rem)]" data-testid="chat-app">
      <h1 className="sr-only">{c.title}</h1>
      <aside className={cn('w-full shrink-0 border-line lg:block lg:w-80 lg:border-r', detail ? 'hidden' : 'block')}>
        {picking ? <Contacts onClose={() => setPicking(false)} /> : <ChatList list={shown} activeId={detail?.id} onNew={() => setPicking(true)} />}
      </aside>
      <section className={cn('min-w-0 flex-1', detail ? 'flex' : 'hidden lg:flex')}>
        {detail && page ? (
          <div className="flex min-w-0 flex-1 flex-col">
            <Thread key={detail.id} detail={detail} page={page} />
          </div>
        ) : (
          <div className="grid flex-1 place-items-center p-8 text-center" data-testid="chat-placeholder">
            <div className="max-w-sm">
              <span className="mx-auto grid size-16 place-items-center rounded-3xl bg-brand/10 text-brand">
                <MessagesSquare className="size-8" aria-hidden />
              </span>
              <h2 className="mt-4 font-display text-xl font-bold">{c.pick}</h2>
              <p className="mt-1 text-sm text-ink-soft">{c.pickText}</p>
              <p className="mt-4 text-xs text-ink-faint">{c.safety}</p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
