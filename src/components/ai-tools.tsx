"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  getTranslationModelKey,
  type LocalModelKey,
} from "@/config/local-ai-models";
import { LocalModelPanel } from "@/components/ai-tools/local-model-panel";
import {
  type LocalChatMessage,
  useLocalModel,
} from "@/components/ai-tools/local-model-hook";

const fieldClass =
  "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-violet-950";
const buttonClass =
  "rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800";
const MAX_PROMPT_CHARS = 8_000;

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
      {label}
      {children}
    </label>
  );
}

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

function openChatDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(
        new Error("This browser does not support local conversation storage."),
      );
      return;
    }
    const request = indexedDB.open("daros360tools-local-ai", 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains("conversations")) {
        database.createObjectStore("conversations", { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Could not open local storage."));
    request.onblocked = () =>
      reject(
        new Error(
          "Close other Daros 360 Tools tabs to enable local conversation storage.",
        ),
      );
  });
}

async function loadConversation(): Promise<ChatMessage[]> {
  const database = await openChatDatabase();
  return new Promise((resolve, reject) => {
    const request = database
      .transaction("conversations", "readonly")
      .objectStore("conversations")
      .get("chat");
    request.onsuccess = () => {
      const messages = request.result?.messages;
      database.close();
      resolve(
        Array.isArray(messages)
          ? messages.filter(
              (message: unknown): message is ChatMessage =>
                typeof message === "object" &&
                message !== null &&
                "role" in message &&
                "content" in message &&
                ((message as ChatMessage).role === "user" ||
                  (message as ChatMessage).role === "assistant") &&
                typeof (message as ChatMessage).content === "string",
            )
          : [],
      );
    };
    request.onerror = () => {
      database.close();
      reject(
        request.error ?? new Error("Could not read the local conversation."),
      );
    };
  });
}

async function saveConversation(messages: ChatMessage[]) {
  const database = await openChatDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = database.transaction("conversations", "readwrite");
    transaction.objectStore("conversations").put({ id: "chat", messages });
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(
        transaction.error ??
          new Error("Could not save the local conversation."),
      );
    };
    transaction.onabort = () => {
      database.close();
      reject(
        transaction.error ??
          new Error("Local conversation storage was interrupted."),
      );
    };
  });
}

async function deleteConversation() {
  const database = await openChatDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = database.transaction("conversations", "readwrite");
    transaction.objectStore("conversations").delete("chat");
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(
        transaction.error ??
          new Error("Could not clear the local conversation."),
      );
    };
  });
}

function copyText(value: string) {
  if (!navigator.clipboard?.writeText) {
    return Promise.reject(
      new Error("Clipboard access is unavailable in this browser."),
    );
  }
  return navigator.clipboard.writeText(value);
}

function ToolHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <header>
      <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
        {title}
      </h2>
      <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
        {description}
      </p>
    </header>
  );
}

function ChatAssistant() {
  const engine = useLocalModel("writer");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [storageReady, setStorageReady] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [pendingPrompt, setPendingPrompt] = useState("");

  useEffect(() => {
    let active = true;
    void loadConversation()
      .then((stored) => {
        if (!active) return;
        setMessages(stored.slice(-40));
        setStorageReady(true);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setStorageError(
          error instanceof Error
            ? error.message
            : "Could not read local conversation history.",
        );
        setStorageReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    void saveConversation(messages).catch((error: unknown) =>
      setStorageError(
        error instanceof Error
          ? error.message
          : "Could not save local conversation history.",
      ),
    );
  }, [messages, storageReady]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompt = input.trim();
    if (
      !prompt ||
      prompt.length > MAX_PROMPT_CHARS ||
      engine.status !== "ready"
    )
      return;
    const next = [...messages, { role: "user" as const, content: prompt }];
    setMessages(next);
    setPendingPrompt(prompt);
    setInput("");
    setFeedback("");
    const modelMessages: LocalChatMessage[] = [
      {
        role: "system",
        content:
          "You are a helpful assistant. Be concise, acknowledge uncertainty, and do not claim to have verified facts or executed actions.",
      },
      ...next.slice(-12),
    ];
    engine.generate(modelMessages, 192, (response) => {
      setPendingPrompt("");
      if (typeof response !== "string" || !response.trim()) {
        setFeedback("The model returned no response. Try a shorter prompt.");
        return;
      }
      setMessages((current) => [
        ...current,
        { role: "assistant", content: response },
      ]);
    });
  }

  async function clearHistory() {
    engine.cancel();
    setPendingPrompt("");
    setFeedback("");
    try {
      await deleteConversation();
      setMessages([]);
      setStorageError("");
      setFeedback("Local conversation history cleared.");
    } catch (error) {
      setStorageError(
        error instanceof Error
          ? error.message
          : "Could not clear local history.",
      );
    }
  }

  return (
    <div className="space-y-5">
      <ToolHeading
        title="Chat with a local model"
        description="Load a compact language model on demand, then chat in your browser. Conversation history is stored in this browser's IndexedDB and can be cleared here."
      />
      <LocalModelPanel modelKey="writer" engine={engine} />
      {storageError && (
        <p
          role="alert"
          className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200"
        >
          {storageError}
        </p>
      )}
      <div
        className="max-h-[28rem] space-y-3 overflow-y-auto rounded-xl border border-slate-200 p-4 dark:border-slate-800"
        aria-live="polite"
      >
        {messages.length === 0 && (
          <p className="text-sm text-slate-500">
            Your local conversation will appear here.
          </p>
        )}
        {messages.map((message, index) => (
          <article
            key={`${index}-${message.role}`}
            className={`rounded-xl p-3 ${message.role === "user" ? "ml-8 bg-violet-50 dark:bg-violet-950/40" : "mr-8 bg-slate-100 dark:bg-slate-900"}`}
          >
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {message.role === "user" ? "You" : "Local model"}
            </h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
              {message.content ||
                (engine.status === "running" ? "Generating…" : "")}
            </p>
            {message.role === "assistant" && message.content && (
              <button
                type="button"
                className={`${buttonClass} mt-2`}
                onClick={() =>
                  void copyText(message.content)
                    .then(() => setFeedback("Response copied."))
                    .catch((error: unknown) =>
                      setFeedback(
                        error instanceof Error ? error.message : "Copy failed.",
                      ),
                    )
                }
              >
                Copy response
              </button>
            )}
          </article>
        ))}
        {pendingPrompt && engine.status === "running" && (
          <article className="mr-8 rounded-xl bg-slate-100 p-3 dark:bg-slate-900">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Local model
            </h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
              {typeof engine.result === "string" && engine.result
                ? engine.result
                : "Generating…"}
            </p>
          </article>
        )}
      </div>
      <form onSubmit={submit} className="space-y-3">
        <label className="block text-sm font-medium">
          Message
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={MAX_PROMPT_CHARS}
            rows={3}
            className={fieldClass}
            placeholder="Ask a question…"
          />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            {input.length}/{MAX_PROMPT_CHARS} characters
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              className={buttonClass}
              onClick={() => void clearHistory()}
            >
              Clear conversation
            </button>
            <button
              type="submit"
              disabled={
                !input.trim() || engine.status !== "ready" || !storageReady
              }
              className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Send locally
            </button>
          </div>
        </div>
      </form>
      {feedback && (
        <p role="status" className="text-sm">
          {feedback}
        </p>
      )}
    </div>
  );
}

const textTools: Record<
  string,
  {
    title: string;
    description: string;
    label: string;
    placeholder: string;
    system: string;
    prompt: (input: string, extra: string) => string;
    model?: LocalModelKey;
  }
> = {
  "text-generator": {
    title: "Generate a short English draft",
    description:
      "Provide a topic and optional style. The compact model produces an unverified draft locally.",
    label: "Topic or prompt",
    placeholder: "A short introduction to urban gardening",
    system:
      "Write a concise, useful English draft. Do not invent specific facts, citations, or statistics.",
    prompt: (input, extra) =>
      `Write a short ${extra || "clear"} draft about this topic:\n${input}`,
  },
  "email-writer": {
    title: "Draft an email",
    description:
      "Turn brief notes into a concise email. Review names, dates, and commitments before sending.",
    label: "What should the email say?",
    placeholder: "Ask the team to review the project outline by Friday.",
    system:
      "Draft concise, professional emails. Do not invent recipients, dates, or commitments.",
    prompt: (input, extra) =>
      `Write a ${extra || "professional"} email based only on these notes. Include a subject line and a concise body:\n${input}`,
  },
  "paragraph-rewriter": {
    title: "Rewrite a paragraph",
    description:
      "Rewrite up to 8,000 characters in a selected style. Compare the output with your original.",
    label: "Paragraph",
    placeholder: "Paste a paragraph to rephrase…",
    system:
      "Rewrite the supplied text in the requested style while preserving its meaning. Do not add factual claims.",
    prompt: (input, extra) =>
      `Rewrite this paragraph in a ${extra || "clear"} style:\n${input}`,
  },
  "grammar-checker": {
    title: "Review grammar and spelling",
    description:
      "Ask a local language model for suggested edits. Its corrections may be wrong; review them before use.",
    label: "English text",
    placeholder: "Paste a short passage to review…",
    system:
      "Review English spelling and grammar. Return a corrected version followed by a short list of changes. Do not change meaning or invent facts.",
    prompt: (input) => `Review this text and suggest corrections:\n${input}`,
  },
  "text-summarizer": {
    title: "Summarize text into key points",
    description:
      "Create a concise summary from supplied text. For useful results, include a passage up to 8,000 characters.",
    label: "Text to summarize",
    placeholder: "Paste the text you want summarized…",
    system:
      "Summarize only the source content. Distinguish uncertainty and do not introduce new facts.",
    prompt: (input, extra) =>
      `Summarize this text as ${extra || "a concise paragraph"}:\n${input}`,
  },
  "blog-generator": {
    title: "Draft a structured article",
    description:
      "Generate an outline and brief introduction from a topic. Verify every claim before publishing.",
    label: "Topic",
    placeholder: "How to plan a small balcony garden",
    system:
      "Create a short article outline and introduction. Do not invent citations, statistics, or claims that need evidence.",
    prompt: (input, extra) =>
      `Create a short article outline and introduction about:\n${input}\nKeywords to consider naturally: ${extra || "none"}`,
  },
  "social-caption-generator": {
    title: "Draft social captions",
    description:
      "Create short platform-aware caption drafts. The model does not access current platform trends.",
    label: "Post topic or context",
    placeholder: "A behind-the-scenes look at our new product",
    system:
      "Write concise social-media caption options. Avoid claims, endorsements, and hashtags not supported by the prompt.",
    prompt: (input, extra) =>
      `Draft two short captions for ${extra || "a general social platform"} about:\n${input}`,
  },
  "hashtag-generator": {
    title: "Suggest topic-related hashtags",
    description:
      "Suggestions are generated locally from your topic. They are not live popularity or trend data.",
    label: "Topic",
    placeholder: "Home bread baking",
    system:
      "Suggest relevant, non-misleading hashtags from the given topic. Group by broad and specific relevance. Do not claim popularity or live trend status.",
    prompt: (input) =>
      `Suggest up to 12 relevant hashtags for this topic and group them by broad versus specific relevance:\n${input}`,
  },
  "code-assistant": {
    title: "Ask the local code model",
    description:
      "Generate or explain short examples. Review all output before running it, especially code affecting files, accounts, or services.",
    label: "Code question or snippet",
    placeholder: "Explain what this function does…",
    system:
      "You are a code assistant. Provide concise examples and explanations. Flag assumptions. Never claim code was run or tested.",
    prompt: (input, extra) =>
      `${extra || "Explain or draft a short code example"}:\n${input}`,
    model: "code",
  },
  "sql-generator": {
    title: "Draft an SQL query",
    description:
      "Generate a draft for the selected dialect. Inspect it carefully and run only against a safe, authorized test database.",
    label: "What should the query do?",
    placeholder: "Select active customers created this month…",
    system:
      "Draft SQL only from the user's description. State assumptions. Do not claim to execute it. Warn when a request could modify data.",
    prompt: (input, extra) =>
      `Draft a ${extra || "PostgreSQL"} SQL query for this request. Explain assumptions and include a read-only query where possible:\n${input}`,
    model: "code",
  },
  "regex-generator": {
    title: "Draft and test a regular expression",
    description:
      "The local code model drafts a pattern; the browser's JavaScript RegExp engine tests it against your sample text.",
    label: "Describe the pattern you need",
    placeholder: "Find dates written as YYYY-MM-DD",
    system:
      "Draft a JavaScript regular expression and explain its limits. Put the expression in /pattern/flags form. Do not claim it covers formats not specified.",
    prompt: (input, extra) =>
      `Draft a JavaScript regular expression for:\n${input}\nExample text to consider:\n${extra || "(none provided)"}`,
    model: "code",
  },
};

function AiTextTool({ slug }: { slug: string }) {
  const config = textTools[slug];
  const engine = useLocalModel(config.model ?? "writer");
  const [input, setInput] = useState("");
  const [extra, setExtra] = useState("");
  const [sample, setSample] = useState("");
  const [dialect, setDialect] = useState("PostgreSQL");
  const [style, setStyle] = useState("clear");
  const [feedback, setFeedback] = useState("");
  const output = typeof engine.result === "string" ? engine.result : "";

  function run() {
    const value = input.trim();
    if (!value || value.length > MAX_PROMPT_CHARS || engine.status !== "ready")
      return;
    const detail =
      slug === "sql-generator"
        ? dialect
        : slug === "regex-generator"
          ? sample
          : extra || style;
    const messages: LocalChatMessage[] = [
      { role: "system", content: config.system },
      { role: "user", content: config.prompt(value, detail) },
    ];
    setFeedback("");
    engine.generate(messages, slug === "blog-generator" ? 256 : 192);
  }

  let regexResult = "";
  if (slug === "regex-generator" && output && sample) {
    const match = output.match(/\/((?:\\.|[^/])+)\/([dgimsuvy]*)/);
    if (!match) {
      regexResult =
        "No /pattern/flags expression was found in the model response.";
    } else {
      try {
        const regex = new RegExp(match[1], match[2].replace(/[gy]/g, ""));
        regexResult = `Matches: ${JSON.stringify([...sample.matchAll(new RegExp(regex.source, regex.flags.includes("g") ? regex.flags : `${regex.flags}g`))].map((item) => item[0]))}`;
      } catch (error) {
        regexResult =
          error instanceof Error
            ? `Invalid JavaScript pattern: ${error.message}`
            : "The pattern is invalid.";
      }
    }
  }

  const extraLabel =
    slug === "email-writer"
      ? "Tone"
      : slug === "paragraph-rewriter"
        ? "Writing style"
        : slug === "text-summarizer"
          ? "Summary format"
          : slug === "blog-generator"
            ? "Optional keywords"
            : slug === "social-caption-generator"
              ? "Platform"
              : slug === "code-assistant"
                ? "Task (optional)"
                : "";

  return (
    <div className="space-y-5">
      <ToolHeading title={config.title} description={config.description} />
      <LocalModelPanel modelKey={config.model ?? "writer"} engine={engine} />
      {(slug === "text-generator" ||
        slug === "email-writer" ||
        slug === "paragraph-rewriter" ||
        slug === "text-summarizer" ||
        slug === "blog-generator" ||
        slug === "social-caption-generator" ||
        slug === "code-assistant") && (
        <Field label={extraLabel}>
          {slug === "email-writer" ||
          slug === "paragraph-rewriter" ||
          slug === "text-summarizer" ? (
            <select
              value={style}
              onChange={(event) => setStyle(event.target.value)}
              className={fieldClass}
            >
              {(slug === "email-writer"
                ? ["professional", "friendly", "formal"]
                : slug === "paragraph-rewriter"
                  ? ["clear", "simple", "formal", "professional", "creative"]
                  : [
                      "a concise paragraph",
                      "three bullet points",
                      "a one-sentence summary",
                    ]
              ).map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          ) : (
            <input
              value={extra}
              onChange={(event) => setExtra(event.target.value)}
              className={fieldClass}
              placeholder={
                slug === "social-caption-generator"
                  ? "Instagram, LinkedIn, or another platform"
                  : "Optional detail"
              }
              maxLength={500}
            />
          )}
        </Field>
      )}
      {slug === "sql-generator" && (
        <Field label="SQL dialect">
          <select
            value={dialect}
            onChange={(event) => setDialect(event.target.value)}
            className={fieldClass}
          >
            {["PostgreSQL", "MySQL", "SQLite", "SQL Server"].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
      )}
      <Field label={config.label}>
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          rows={5}
          maxLength={MAX_PROMPT_CHARS}
          className={fieldClass}
          placeholder={config.placeholder}
        />
      </Field>
      {slug === "regex-generator" && (
        <Field label="Sample text to test locally">
          <textarea
            value={sample}
            onChange={(event) => setSample(event.target.value)}
            rows={3}
            maxLength={4_000}
            className={fieldClass}
            placeholder="Add representative sample text…"
          />
        </Field>
      )}
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-slate-500">
          {input.length}/{MAX_PROMPT_CHARS} characters
        </span>
        <button
          type="button"
          disabled={!input.trim() || engine.status !== "ready"}
          onClick={run}
          className="rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {engine.status === "running"
            ? "Generating locally…"
            : "Generate locally"}
        </button>
      </div>
      {output && (
        <section className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold">Model output</h3>
            <button
              type="button"
              className={buttonClass}
              onClick={() =>
                void copyText(output)
                  .then(() => setFeedback("Output copied."))
                  .catch((error: unknown) =>
                    setFeedback(
                      error instanceof Error ? error.message : "Copy failed.",
                    ),
                  )
              }
            >
              Copy output
            </button>
          </div>
          <pre className="whitespace-pre-wrap break-words text-sm leading-6">
            {output}
          </pre>
          {regexResult && (
            <p
              role="status"
              className="rounded-lg bg-slate-100 p-3 text-sm dark:bg-slate-900"
            >
              {regexResult}
            </p>
          )}
        </section>
      )}
      {feedback && (
        <p role="status" className="text-sm">
          {feedback}
        </p>
      )}
    </div>
  );
}

function TranslationTool() {
  const [direction, setDirection] = useState<"en-fr" | "fr-en">("en-fr");
  const modelKey = getTranslationModelKey(
    direction === "en-fr" ? "en" : "fr",
    direction === "en-fr" ? "fr" : "en",
  );
  return (
    <div className="space-y-5">
      <Field label="Translation direction">
        <select
          value={direction}
          onChange={(event) =>
            setDirection(event.target.value as typeof direction)
          }
          className={fieldClass}
        >
          <option value="en-fr">English → French</option>
          <option value="fr-en">French → English</option>
        </select>
      </Field>
      <TranslationDirectionTool
        key={direction}
        modelKey={modelKey}
        direction={direction}
      />
    </div>
  );
}

function TranslationDirectionTool({
  modelKey,
  direction,
}: {
  modelKey: "en-fr" | "fr-en";
  direction: "en-fr" | "fr-en";
}) {
  const engine = useLocalModel(modelKey);
  const [input, setInput] = useState("");
  const [feedback, setFeedback] = useState("");
  const output = typeof engine.result === "string" ? engine.result : "";

  function translate() {
    if (
      !input.trim() ||
      input.length > MAX_PROMPT_CHARS ||
      engine.status !== "ready"
    )
      return;
    setFeedback("");
    engine.translate(input.trim());
  }

  return (
    <div className="space-y-5">
      <ToolHeading
        title="Translate English and French locally"
        description="Choose one of two directions. Translation model files are downloaded only after loading; review results for names, context, and technical meaning."
      />
      <LocalModelPanel modelKey={modelKey} engine={engine} />
      <Field
        label={
          direction === "en-fr" ? "English source text" : "French source text"
        }
      >
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          rows={5}
          maxLength={MAX_PROMPT_CHARS}
          className={fieldClass}
          placeholder="Enter text to translate…"
        />
      </Field>
      <button
        type="button"
        disabled={!input.trim() || engine.status !== "ready"}
        onClick={translate}
        className="rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
      >
        Translate on this device
      </button>
      {output && (
        <section className="space-y-2 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold">Translation</h3>
            <button
              type="button"
              className={buttonClass}
              onClick={() =>
                void copyText(output)
                  .then(() => setFeedback("Translation copied."))
                  .catch((error: unknown) =>
                    setFeedback(
                      error instanceof Error ? error.message : "Copy failed.",
                    ),
                  )
              }
            >
              Copy
            </button>
          </div>
          <p className="whitespace-pre-wrap text-sm leading-6">{output}</p>
        </section>
      )}
      {feedback && (
        <p role="status" className="text-sm">
          {feedback}
        </p>
      )}
    </div>
  );
}

type ResumeFields = {
  name: string;
  contact: string;
  headline: string;
  summary: string;
  experience: string;
  education: string;
  skills: string;
};

function ResumeBuilder() {
  const [fields, setFields] = useState<ResumeFields>({
    name: "",
    contact: "",
    headline: "",
    summary: "",
    experience: "",
    education: "",
    skills: "",
  });
  const [feedback, setFeedback] = useState("");
  const update = (key: keyof ResumeFields, value: string) =>
    setFields((current) => ({ ...current, [key]: value }));

  return (
    <div className="space-y-5">
      <ToolHeading
        title="Build a resume in your browser"
        description="Create and preview a simple resume using local form data. Nothing is sent to a service. Use your browser's print dialog to save as PDF."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {(
          [
            ["name", "Full name", 1],
            ["contact", "Contact details", 2],
            ["headline", "Professional headline", 1],
            ["summary", "Professional summary", 3],
            ["experience", "Experience", 5],
            ["education", "Education", 4],
            ["skills", "Skills", 3],
          ] as const
        ).map(([key, label, rows]) => (
          <label
            key={key}
            className={`block text-sm font-medium ${rows > 1 ? "sm:col-span-2" : ""}`}
          >
            {label}
            {rows === 1 ? (
              <input
                value={fields[key]}
                onChange={(event) => update(key, event.target.value)}
                className={fieldClass}
                maxLength={2_000}
              />
            ) : (
              <textarea
                value={fields[key]}
                onChange={(event) => update(key, event.target.value)}
                className={fieldClass}
                rows={rows}
                maxLength={5_000}
              />
            )}
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => {
            window.print();
            setFeedback("Choose Save as PDF in your browser's print dialog.");
          }}
          className="rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white"
        >
          Print / Save as PDF
        </button>
        <button
          type="button"
          className={buttonClass}
          onClick={() => {
            setFields({
              name: "",
              contact: "",
              headline: "",
              summary: "",
              experience: "",
              education: "",
              skills: "",
            });
            setFeedback("Resume form cleared.");
          }}
        >
          Clear form
        </button>
      </div>
      <article className="min-h-64 rounded-xl border border-slate-200 bg-white p-8 text-slate-900 dark:border-slate-800 dark:bg-white">
        <h2 className="text-2xl font-bold">{fields.name || "Your name"}</h2>
        <p className="mt-1 font-medium text-violet-800">
          {fields.headline || "Professional headline"}
        </p>
        <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
          {fields.contact}
        </p>
        {(["summary", "experience", "education", "skills"] as const).map(
          (key) =>
            fields[key] && (
              <section key={key} className="mt-5">
                <h3 className="border-b border-slate-200 pb-1 text-sm font-bold uppercase tracking-wide">
                  {key}
                </h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
                  {fields[key]}
                </p>
              </section>
            ),
        )}
      </article>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        This resume builder does not create AI-generated claims. Add only
        accurate information you can substantiate.
      </p>
      {feedback && (
        <p role="status" className="text-sm">
          {feedback}
        </p>
      )}
    </div>
  );
}

function UnavailableImageGenerator() {
  return (
    <div className="space-y-4">
      <ToolHeading
        title="Local AI image generation is not available"
        description="This site does not currently have a verified, appropriately licensed browser model configured for image generation."
      />
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
        No image will be generated here. We will not substitute a remote
        service, paid API, mock output, or model whose license and browser
        requirements have not been verified.
      </div>
    </div>
  );
}

export function AiTool({ slug }: { slug: string }) {
  if (slug === "chat-assistant") return <ChatAssistant />;
  if (slug === "translation-tool") return <TranslationTool />;
  if (slug === "resume-builder") return <ResumeBuilder />;
  if (slug === "image-generator") return <UnavailableImageGenerator />;
  if (textTools[slug]) return <AiTextTool slug={slug} />;
  return (
    <p
      role="alert"
      className="rounded-xl border border-red-200 p-4 text-sm text-red-700"
    >
      This AI tool is not available.
    </p>
  );
}
