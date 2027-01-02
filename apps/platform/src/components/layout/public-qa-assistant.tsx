"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Bot, MessageCircle, Minus, Send, X } from "lucide-react";

type Message = { id: number; role: "visitor" | "assistant"; text: string };

const suggestions = ["What can I do on BugForge?", "How do I write a clear bug report?", "What is regression testing?"];

function answerFor(question: string) {
  const text = question.toLowerCase();
  if (/bugforge|platform|what can i do|features/.test(text)) {
    return "BugForge is a QA practice platform. Explore ShopFlow, TripDesk, and FinDesk, then write and run test cases, report findings, and practice retesting and regression.";
  }
  if (/sign.?up|register|account|login|log in|password/.test(text)) {
    return "Create an account with email and password to save your QA work. Use Log in or Create account in the site navigation. Account-specific guidance and saved work are available after you sign in.";
  }
  if (/bug report|report|defect/.test(text)) {
    return "A useful bug report names one issue, lists any preconditions, gives numbered reproduction steps, and separates expected behavior from what you observed. Add severity and evidence when they help explain impact or reproduce the issue.";
  }
  if (/severity|priority/.test(text)) {
    return "Severity describes the impact of a defect. Priority describes how soon it should be addressed. Explain user impact and urgency separately.";
  }
  if (/regression|retest|fixed|fix/.test(text)) {
    return "Retesting checks whether a specific fix works. Regression testing checks related areas for unintended changes. Record the steps, expected result, observed result, and outcome for each.";
  }
  if (/test case|scenario|test/.test(text)) {
    return "Keep each test case focused on one outcome. Include a clear goal, preconditions, repeatable data, ordered actions, and observable expected results. Add negative or boundary cases when the requirements support them.";
  }
  if (/shopflow|tripdesk|findesk|practice app|application/.test(text)) {
    return "BugForge includes three fictional practice apps: ShopFlow for ecommerce, TripDesk for travel booking, and FinDesk for simulated finance. Choose an app from the homepage to explore its flows.";
  }
  return "Start with one user goal. Check the normal path, then consider a meaningful boundary or failure path. Write down the exact actions, expected behavior, and what you observed. You can ask me about BugForge, test cases, reports, severity, or regression.";
}

export function PublicQaAssistant() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messageSequence = useRef(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function send(text: string) {
    const question = text.trim().slice(0, 800);
    if (!question) return;
    const id = messageSequence.current + 1;
    messageSequence.current = id + 1;
    setMessages((current) => [...current, { id, role: "visitor", text: question }, { id: id + 1, role: "assistant", text: answerFor(question) }]);
    setDraft("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send(draft);
  }

  return (
    <div className="public-qa-widget">
      <AnimatePresence>
        {open && <motion.section
          className="public-qa-window"
          role="dialog"
          aria-label="BugForge QA assistant"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: .97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: .98 }}
          transition={{ duration: reduceMotion ? .12 : .2, ease: [0.22, 1, 0.36, 1] }}
        >
          <header className="public-qa-header">
            <span className="public-qa-avatar"><Bot size={17} aria-hidden="true" /></span>
            <div className="public-qa-heading"><strong>Virtual QA Assistant</strong><span>General platform and QA guidance</span></div>
            <button type="button" className="public-qa-control" aria-label="Minimize assistant" onClick={() => setOpen(false)}><Minus size={16}/></button>
            <button type="button" className="public-qa-control" aria-label="Close assistant and clear this chat" onClick={() => { setOpen(false); setMessages([]); }}><X size={16}/></button>
          </header>
          <div className="public-qa-messages" aria-live="polite">
            {messages.length === 0 ? <div className="public-qa-welcome">
              <p>Hi! I can help you get started with BugForge and explain QA concepts.</p>
              <div className="public-qa-suggestions">{suggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => send(suggestion)}>{suggestion}</button>)}</div>
            </div> : messages.map((message) => <article key={message.id} className={`public-qa-message is-${message.role}`}>
              <span className="public-qa-message-icon">{message.role === "assistant" ? <Bot size={14}/> : "You"}</span>
              <p>{message.text}</p>
            </article>)}
          </div>
          <form className="public-qa-composer" onSubmit={submit}>
            <label className="sr-only" htmlFor="public-qa-input">Ask a general QA question</label>
            <textarea id="public-qa-input" ref={inputRef} rows={1} maxLength={800} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask a QA question…" />
            <button type="submit" aria-label="Send question" disabled={!draft.trim()}><Send size={16}/></button>
          </form>
          <div className="public-qa-footer"><span>General guidance only. No private learner data is used.</span><Link href="/login?next=%2Fqa-lead">Personalized help <ArrowUpRight size={13}/></Link></div>
        </motion.section>}
      </AnimatePresence>
      {!open && <motion.button
        className="public-qa-launcher"
        type="button"
        aria-label="Open Virtual QA Assistant"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        initial={false}
        whileHover={reduceMotion ? undefined : { y: -2 }}
        whileTap={reduceMotion ? undefined : { scale: .96 }}
      ><MessageCircle size={19}/><span>Ask QA</span></motion.button>}
    </div>
  );
}
