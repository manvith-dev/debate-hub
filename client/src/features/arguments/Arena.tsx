import { useState } from "react";
import { ArgumentTree } from "./ArgumentTree";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../context/AuthContext";
import { useData } from "../../lib/queries";
import { send } from "../../lib/api";
import {
  Empty,
  ErrorBox,
  Pending,
  UserLink,
  Side,
  StatusBadge,
  Countdown,
  Pager,
  safeLink,
  label,
  date,
} from "../../components/common/Common";
import { PhaseDetails, phaseCopy } from "../debates/Pages";
import type {
  Debate,
  Argument,
  ArgumentNode,
  ArgumentList,
  ArgumentVoteCount,
  MyVotes,
  Participant,
  Stats,
  Pagination,
  Relation,
  Opinion,
  VoteValue,
} from "../../types/debate";
const reasons = [
  "harassment",
  "hate_speech",
  "spam",
  "misinformation",
  "off_topic",
  "other",
];
interface ArenaContext {
  d: Debate;
  userId?: string;
  participant: Participant | null;
  votes?: MyVotes;
  counts: ArgumentVoteCount[];
  mutate: (
    method: "post" | "patch" | "delete",
    path: string,
    body?: unknown,
  ) => Promise<boolean>;
  busy: boolean;
}
function ArgumentForm({
  ctx,
  parent,
  relation,
  editing,
  onClose,
}: {
  ctx: ArenaContext;
  parent?: Argument;
  relation?: Relation;
  editing?: Argument;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(editing?.title || ""),
    [content, setContent] = useState(editing?.content || ""),
    [sources, setSources] = useState(editing?.sources.join("\n") || ""),
    [error, setError] = useState("");
  return (
    <form
      className="form arg-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        const urls = sources
          .split("\n")
          .map((x) => x.trim())
          .filter(Boolean);
        if (
          urls.length > 5 ||
          urls.some((x) => !safeLink(x) || x.length > 2048)
        ) {
          setError("Enter up to five valid HTTP/HTTPS source links.");
          return;
        }
        const body = {
          title: title.trim(),
          content: content.trim(),
          sources: urls,
        };
        if (
          await ctx.mutate(
            editing ? "patch" : "post",
            editing
              ? `/arguments/${editing._id}`
              : `/debates/${ctx.d._id}/arguments`,
            editing
              ? body
              : {
                  ...body,
                  ...(parent ? { parentId: parent._id, relation } : {}),
                },
          )
        )
          onClose();
      }}
    >
      <h3>
        {editing
          ? "Edit argument"
          : parent
            ? `${label(relation || "support")} this argument`
            : "Make your argument"}
      </h3>
      <label>
        Title
        <input
          required
          minLength={5}
          maxLength={150}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label>
        Argument
        <textarea
          required
          minLength={20}
          maxLength={5000}
          rows={4}
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
      </label>
      <label>
        Sources (optional, one URL per line)
        <textarea
          rows={2}
          value={sources}
          onChange={(e) => setSources(e.target.value)}
        />
      </label>
      {error && <div className="error">{error}</div>}
      <div className="inline">
        <button className="primary" disabled={ctx.busy}>
          Submit
        </button>
        <button type="button" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  );
}
function ReportForm({
  a,
  ctx,
  onClose,
}: {
  a: Argument;
  ctx: ArenaContext;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("harassment"),
    [description, setDescription] = useState("");
  return (
    <form
      className="form arg-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          await ctx.mutate("post", `/arguments/${a._id}/report`, {
            reason,
            description,
          })
        )
          onClose();
      }}
    >
      <label>
        Reason
        <select value={reason} onChange={(e) => setReason(e.target.value)}>
          {reasons.map((x) => (
            <option key={x} value={x}>
              {label(x)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Additional information
        <textarea
          maxLength={1000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>
      <div className="inline">
        <button disabled={ctx.busy}>Submit report</button>
        <button type="button" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  );
}
function ArgumentCard({
  a,
  ctx,
  children,
}: {
  a: Argument;
  ctx: ArenaContext;
  children?: React.ReactNode;
}) {
  const [mode, setMode] = useState<
    "support" | "challenge" | "edit" | "report" | null
  >(null);
  const own = ctx.userId === a.authorId,
    open = ctx.d.status === "open",
    v = ctx.counts.find((x) => x.argumentId === a._id),
    mine = ctx.votes?.argumentVotes.find((x) => x.argumentId === a._id)?.value;
  const editable = own && open && !a.hasVotes && !a.replyCount;
  return (
    <article className={`comment argument stance-edge-${a.stance}`}>
      <div className="comment-head">
        <UserLink user={a.author} />
        <span className="push">
          <Side stance={a.stance} />
        </span>
      </div>
      {a.parentId && (
        <div className={`relation ${a.relation}`}>
          {label(a.relation)} of parent
        </div>
      )}
      <h3 className="argument-title">{a.title}</h3>
      <p className="preserve">{a.content}</p>
      {a.sources.map((s, i) =>
        safeLink(s) ? (
          <a
            key={i}
            className="reference evidence"
            href={safeLink(s)!}
            target="_blank"
            rel="noopener noreferrer"
          >
            ↗ Evidence {i + 1}: {s}
          </a>
        ) : null,
      )}
      <small>
        {date(a.createdAt)} · {a.replyCount} replies
      </small>
      <div className="actions">
        <div className="vote">
          {(["helpful", "unhelpful"] as VoteValue[]).map((x, i) => (
            <button
              type="button"
              key={x}
              title={label(x)}
              aria-pressed={mine === x}
              disabled={!ctx.userId || own || !open || ctx.busy || !ctx.votes}
              className={mine === x ? "selected" : ""}
              onClick={() =>
                void ctx.mutate("post", `/arguments/${a._id}/vote`, {
                  value: x,
                })
              }
            >
              {i ? "↓" : "↑"} {i ? (v?.unhelpful ?? 0) : (v?.helpful ?? 0)}
            </button>
          ))}
        </div>
        {open && ctx.participant && a.depth < 12 && (
          <>
            <button className="action" onClick={() => setMode("support")}>
              + Support
            </button>
            <button className="action" onClick={() => setMode("challenge")}>
              ↳ Challenge
            </button>
          </>
        )}
        {editable && (
          <>
            <button className="action" onClick={() => setMode("edit")}>
              Edit
            </button>
            <button
              className="action danger"
              disabled={ctx.busy}
              onClick={() => {
                if (confirm("Delete this argument?"))
                  void ctx.mutate("delete", `/arguments/${a._id}`);
              }}
            >
              Delete
            </button>
          </>
        )}
        {ctx.userId && !own && (
          <button className="action" onClick={() => setMode("report")}>
            ⚑ Report
          </button>
        )}
      </div>
      {mode === "report" ? (
        <ReportForm a={a} ctx={ctx} onClose={() => setMode(null)} />
      ) : mode === "edit" && editable ? (
        <ArgumentForm ctx={ctx} editing={a} onClose={() => setMode(null)} />
      ) : (mode === "support" || mode === "challenge") &&
        open &&
        ctx.participant ? (
        <ArgumentForm
          ctx={ctx}
          parent={a}
          relation={mode}
          onClose={() => setMode(null)}
        />
      ) : null}
      {children}
    </article>
  );
}
function ArgumentBrowser({ ctx }: { ctx: ArenaContext }) {
  const [mode, setMode] = useState<"tree" | "list">("tree");
  const [page, setPage] = useState(1);
  const tree = useData<ArgumentNode[]>(
    ["tree", ctx.d._id],
    `/debates/${ctx.d._id}/arguments/tree`,
    undefined,
    mode === "tree",
  );
  const list = useData<ArgumentList>(
    ["arguments", ctx.d._id, page],
    `/debates/${ctx.d._id}/arguments`,
    { page, limit: 20 },
    mode === "list" || tree.isError,
  );
  const useList = mode === "list" || tree.isError;
  return (
    <>
      <div className="inline section-head">
        <h2>Arguments</h2>
        <div className="push inline">
          <button
            aria-pressed={!useList}
            className={!useList ? "selected" : ""}
            onClick={() => {
              setMode("tree");
              if (tree.isError) void tree.refetch();
            }}
          >
            Tree
          </button>
          <button
            aria-pressed={useList}
            className={useList ? "selected" : ""}
            onClick={() => setMode("list")}
          >
            List
          </button>
        </div>
      </div>
      {useList ? (
        <>
          {tree.isError && mode === "tree" && (
            <p className="muted">
              Tree unavailable. Showing paginated arguments instead.
            </p>
          )}
          {list.isPending ? (
            <Pending />
          ) : list.isError ? (
            <ErrorBox error={list.error} />
          ) : list.data?.arguments.length ? (
            list.data.arguments.map((a) => (
              <ArgumentCard key={a._id} a={a} ctx={ctx}>
                {a.parentId && (
                  <small>Reply to argument {a.parentId.slice(-6)}</small>
                )}
              </ArgumentCard>
            ))
          ) : (
            <Empty>No arguments yet.</Empty>
          )}
          <Pager pagination={list.data?.pagination} onPage={setPage} />
        </>
      ) : tree.isPending ? (
        <Pending />
      ) : tree.data?.length ? (
        <ArgumentTree
          title={ctx.d.title}
          roots={tree.data}
          counts={ctx.counts}
          renderDetails={(argument) => (
            <ArgumentCard key={argument._id} a={argument} ctx={ctx} />
          )}
        />
      ) : (
        <Empty>Be the first to contribute an argument.</Empty>
      )}
    </>
  );
}
function Participants({ id }: { id: string }) {
  const [page, setPage] = useState(1),
    [show, setShow] = useState(false);
  const q = useData<{ participants: Participant[]; pagination: Pagination }>(
    ["participants", id, page],
    `/debates/${id}/participants`,
    { page, limit: 10 },
    show,
  );
  return (
    <div className="panel">
      <button className="text-button" onClick={() => setShow(!show)}>
        {show ? "− Hide participants" : "+ View participants"}
      </button>
      {show &&
        (q.isPending ? (
          <Pending />
        ) : q.isError ? (
          <ErrorBox error={q.error} />
        ) : (
          <>
            {q.data?.participants.length ? (
              q.data.participants.map((p) => (
                <div className="rank" key={p._id}>
                  <UserLink user={p.user} />
                  <Side stance={p.stance} />
                </div>
              ))
            ) : (
              <Empty>No participants yet.</Empty>
            )}
            <Pager pagination={q.data?.pagination} onPage={setPage} />
          </>
        ))}
    </div>
  );
}
function OpinionPanel({ ctx }: { ctx: ArenaContext }) {
  const phase =
    ctx.d.status === "open"
      ? "initial"
      : ctx.d.status === "voting"
        ? "final"
        : null;
  const [choice, setChoice] = useState<Opinion>("undecided");
  if (!phase) return null;
  const voted = ctx.votes?.[phase];
  return (
    <div className="panel">
      <h3>
        {phase === "initial" ? "Your initial opinion" : "Your final opinion"}
      </h3>
      <p className="excerpt">
        {phase === "initial"
          ? "Record your opinion before reading more arguments."
          : "After reading both sides, where do you stand?"}{" "}
        Opinions can only be submitted once per phase.
      </p>
      {!ctx.userId ? (
        <Link className="text-button" to="/login">
          Sign in to cast your opinion →
        </Link>
      ) : !ctx.votes ? (
        <small>Loading your voting status…</small>
      ) : voted ? (
        <div className="notice">Recorded: {label(voted)}</div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void ctx.mutate("post", `/debates/${ctx.d._id}/vote`, {
              phase,
              choice,
            });
          }}
        >
          <div className="side-picker inline">
            {(["for", "against", "undecided"] as Opinion[]).map((x) => (
              <button
                type="button"
                key={x}
                className={choice === x ? "active" : ""}
                onClick={() => setChoice(x)}
              >
                {label(x)}
              </button>
            ))}
          </div>
          <button className="primary" disabled={ctx.busy}>
            Submit {phase} opinion
          </button>
        </form>
      )}
    </div>
  );
}
export function Arena() {
  const { id } = useParams();
  const { user } = useAuth();
  const qc = useQueryClient(),
    navigate = useNavigate();
  const dQ = useData<Debate>(
      ["debate", id],
      `/debates/${id}`,
      undefined,
      true,
      10000,
    ),
    stats = useData<Stats>(
      ["stats", id],
      `/debates/${id}/stats`,
      undefined,
      !!dQ.data,
    ),
    part = useData<Participant | null>(
      ["private", user?._id, "participation", id],
      `/debates/${id}/participation`,
      undefined,
      !!user && !!dQ.data,
    ),
    votes = useData<MyVotes>(
      ["private", user?._id, "votes", id],
      `/debates/${id}/my-votes`,
      undefined,
      !!user && !!dQ.data,
    ),
    counts = useData<ArgumentVoteCount[]>(
      ["counts", id],
      `/debates/${id}/argument-votes`,
      undefined,
      !!dQ.data,
    );
  const [error, setError] = useState<unknown>(null),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [form, setForm] = useState(false);
  async function mutate(
    method: "post" | "patch" | "delete",
    path: string,
    body?: unknown,
  ) {
    if (busy) return false;
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      await send(method, path, body);
      await qc.invalidateQueries();
      setNotice("Saved successfully.");
      return true;
    } catch (e) {
      setError(e);
      return false;
    } finally {
      setBusy(false);
    }
  }
  if (dQ.isPending) return <Pending />;
  if (dQ.isError) return <ErrorBox error={dQ.error} />;
  if (!dQ.data) return <Empty>Debate not found.</Empty>;
  const d = dQ.data,
    ctx: ArenaContext = {
      d,
      userId: user?._id,
      participant: part.data ?? null,
      votes: votes.data,
      counts: counts.data ?? [],
      mutate,
      busy,
    };
  return (
    <>
      <Link className="back" to="/debates">
        ← Back to debates
      </Link>
      <article className="panel">
        <div className="post-top">
          <StatusBadge status={d.status} />
          <span className="kind">{label(d.type)}</span>
          <span className="tag">{label(d.category)}</span>
        </div>
        <h1>{d.title}</h1>
        <p className="excerpt">{d.description}</p>
        <Countdown debate={d} />
        <PhaseDetails d={d} />
        <p className="muted phase-copy">{phaseCopy[d.status]}</p>
        {d.rules.length > 0 && (
          <details>
            <summary>Debate rules</summary>
            <ol>
              {d.rules.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ol>
          </details>
        )}
        {d.creatorId === user?._id &&
          d.type === "community" &&
          d.status === "scheduled" && (
            <div className="actions">
              <Link className="primary" to={`/debates/${id}/edit`}>
                Edit debate
              </Link>
              <button
                disabled={busy}
                onClick={async () => {
                  if (
                    confirm("Delete this scheduled debate?") &&
                    (await mutate("delete", `/debates/${id}`))
                  )
                    navigate("/debates");
                }}
              >
                Delete
              </button>
            </div>
          )}
        {d.status === "completed" && (
          <Link className="primary" to={`/debates/${id}/results`}>
            View results →
          </Link>
        )}
      </article>
      {stats.data && (
        <div className="metric-grid">
          <div>
            <small>Participants</small>
            <b>{stats.data.participants.total}</b>
            <small>
              {stats.data.participants.for} for ·{" "}
              {stats.data.participants.against} against
            </small>
          </div>
          <div>
            <small>Arguments</small>
            <b>{stats.data.arguments.total}</b>
            <small>
              {stats.data.arguments.for} for · {stats.data.arguments.against}{" "}
              against
            </small>
          </div>
        </div>
      )}
      <ErrorBox error={stats.error} />
      <ErrorBox error={part.error} />
      <ErrorBox error={votes.error} />
      <ErrorBox error={counts.error} />
      <div className="feedback">
        <ErrorBox error={error} />
        {notice && (
          <div className="notice" role="status">
            {notice}
            <button className="action" onClick={() => setNotice("")}>
              ×
            </button>
          </div>
        )}
      </div>
      <OpinionPanel key={d.status} ctx={ctx} />
      {d.status === "open" && (
        <div className="panel">
          <h3>Take a side</h3>
          <p className="excerpt">
            Choose the perspective you want to argue for.
          </p>
          {!user ? (
            <Link className="primary" to="/login">
              Sign in to join
            </Link>
          ) : part.isPending ? (
            <Pending />
          ) : part.isError ? (
            <ErrorBox error={part.error} />
          ) : ctx.participant ? (
            <>
              <div className="inline">
                <Side stance={ctx.participant.stance} />
                <button
                  disabled={busy}
                  className="primary"
                  onClick={() => setForm(!form)}
                >
                  + Add argument
                </button>
                {!ctx.participant.hasContributed && (
                  <button
                    disabled={busy}
                    onClick={() => void mutate("post", `/debates/${id}/leave`)}
                  >
                    Leave / switch sides
                  </button>
                )}
              </div>
              {form && (
                <ArgumentForm ctx={ctx} onClose={() => setForm(false)} />
              )}
            </>
          ) : (
            <div className="inline">
              <button
                className="primary"
                disabled={busy}
                onClick={() =>
                  void mutate("post", `/debates/${id}/join`, { stance: "for" })
                }
              >
                Join Support
              </button>
              <button
                disabled={busy}
                onClick={() =>
                  void mutate("post", `/debates/${id}/join`, {
                    stance: "against",
                  })
                }
              >
                Join Oppose
              </button>
            </div>
          )}
        </div>
      )}
      <Participants id={d._id} />
      <ArgumentBrowser ctx={ctx} />
    </>
  );
}
