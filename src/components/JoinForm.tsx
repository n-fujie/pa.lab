"use client";

import { useState } from "react";
import { joinMessage, joinQuestions, SESSION_ID, SESSION_IOS_LINK, SESSION_MESSAGE_LIMIT, type JoinAnswers } from "@/data/community";

const button = "min-h-11 border border-foreground px-5 py-2 text-sm hover:bg-foreground hover:text-background";

/** Copies text; if the browser refuses, the text stays selectable on the page and the person is told so. */
function CopyButton({ text, label, onRefuse }: { text: string; label: string; onRefuse?: () => boolean }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const copy = async () => {
    if (onRefuse?.()) return;
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
      setTimeout(() => setState("idle"), 2500);
    } catch {
      setState("failed");
    }
  };
  return (
    <span>
      <button type="button" className={button} onClick={copy}>{label}</button>
      <span role="status" className="ml-3 text-sm text-muted">
        {state === "done" ? "Copied" : state === "failed" ? "Your browser did not allow copying. Select the text and copy it." : ""}
      </span>
    </span>
  );
}

export function SessionId() {
  return (
    <div>
      <p className="mono select-all break-all border border-border bg-surface px-4 py-3 text-sm" data-testid="session-id">{SESSION_ID}</p>
      <div className="mt-3"><CopyButton text={SESSION_ID} label="Copy Session ID" /></div>
      <p className="mt-3 text-sm">
        <a href={SESSION_IOS_LINK}>On iPhone with Session installed: open a message to P/A</a>
      </p>
    </div>
  );
}

export function JoinForm() {
  const [answers, setAnswers] = useState<JoinAnswers>({ about: "", practice: "", explore: "", reason: "" });
  const [checked, setChecked] = useState(false);
  const missing = joinQuestions.filter((q) => !answers[q.id].trim());
  const message = joinMessage(answers);

  return (
    <form className="max-w-[72ch] space-y-6" onSubmit={(e) => e.preventDefault()} noValidate>
      {joinQuestions.map((q) => {
        const bad = checked && !answers[q.id].trim();
        return (
          <div key={q.id}>
            <label htmlFor={`join-${q.id}`} className="block font-medium">{q.label}</label>
            <p id={`join-${q.id}-hint`} className="mt-0.5 text-sm text-muted">{q.hint}</p>
            <textarea
              id={`join-${q.id}`}
              rows={3}
              value={answers[q.id]}
              onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
              aria-describedby={`join-${q.id}-hint${bad ? ` join-${q.id}-error` : ""}`}
              aria-invalid={bad || undefined}
              className="mt-2 w-full border border-border bg-surface px-3 py-2 text-base"
            />
            {bad && <p id={`join-${q.id}-error`} className="mt-1 text-sm text-red">Please write a few words here.</p>}
          </div>
        );
      })}
      {missing.length === 0 && (
        <div>
          <p className="font-medium">Your message</p>
          <pre className="mt-2 select-all whitespace-pre-wrap break-words border border-border bg-surface px-4 py-3 text-sm" data-testid="join-message">{message}</pre>
          <p className={`mt-1 text-sm ${message.length > SESSION_MESSAGE_LIMIT ? "text-red" : "text-muted"}`} data-testid="join-length">
            {message.length > SESSION_MESSAGE_LIMIT
              ? `${message.length} characters. The free version of Session sends up to ${SESSION_MESSAGE_LIMIT} at a time: shorten it, or send it in parts.`
              : `${message.length} of ${SESSION_MESSAGE_LIMIT} characters.`}
          </p>
        </div>
      )}
      <div>
        <CopyButton
          text={message}
          label="Copy message"
          onRefuse={() => {
            setChecked(true);
            if (missing.length) document.getElementById(`join-${missing[0].id}`)?.focus();
            return missing.length > 0;
          }}
        />
        <p className="mt-3 text-sm text-muted">
          This page does not send or store what you write. It stays in your browser until you paste it into Session.
        </p>
      </div>
    </form>
  );
}
