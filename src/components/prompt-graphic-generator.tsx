"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const fieldClass =
  "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-violet-950";
const buttonClass =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800";

const categories = [
  { value: "poster", label: "Creative poster" },
  { value: "banner", label: "Web banner" },
  { value: "illustration", label: "Geometric illustration" },
  { value: "upi", label: "Generic UPI payment demo" },
  { value: "receipt", label: "Sample receipt" },
  { value: "invoice", label: "Sample invoice" },
  { value: "history", label: "Transaction history demo" },
  { value: "bank", label: "Bank transfer demo" },
  { value: "qr", label: "QR payment demo" },
] as const;

const styles = {
  violet: { accent: "#6d55e8", pale: "#ede9fe", dark: "#252047" },
  blue: { accent: "#2563eb", pale: "#dbeafe", dark: "#142d52" },
  sunset: { accent: "#ea580c", pale: "#ffedd5", dark: "#4a231e" },
  forest: { accent: "#15803d", pale: "#dcfce7", dark: "#163b2b" },
  monochrome: { accent: "#334155", pale: "#e2e8f0", dark: "#172033" },
} as const;

const aspectRatios = {
  square: { label: "Square · 1:1", width: 1200, height: 1200 },
  portrait: { label: "Portrait · 3:4", width: 1200, height: 1600 },
  landscape: { label: "Landscape · 16:9", width: 1600, height: 900 },
  story: { label: "Story · 9:16", width: 900, height: 1600 },
} as const;

type GraphicCategory = (typeof categories)[number]["value"];
type GraphicStyle = keyof typeof styles;
type AspectRatio = keyof typeof aspectRatios;
type GraphicFields = {
  prompt: string;
  category: GraphicCategory;
  style: GraphicStyle;
  aspectRatio: AspectRatio;
  amount: string;
  currency: string;
  sender: string;
  receiver: string;
  transactionId: string;
  dateTime: string;
};
type GraphicResult = {
  url: string;
  width: number;
  height: number;
  alt: string;
};

const initialFields: GraphicFields = {
  prompt: "",
  category: "poster",
  style: "violet",
  aspectRatio: "portrait",
  amount: "1250.00",
  currency: "INR",
  sender: "Aarav Sharma",
  receiver: "Meera Iyer",
  transactionId: "DEMO-TXN-000184",
  dateTime: "",
};

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const corner = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + corner, y);
  context.arcTo(x + width, y, x + width, y + height, corner);
  context.arcTo(x + width, y + height, x, y + height, corner);
  context.arcTo(x, y + height, x, y, corner);
  context.arcTo(x, y, x + width, y, corner);
  context.closePath();
}

function fitText(
  context: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  maxWidth: number,
) {
  let text = value;
  while (text && context.measureText(text).width > maxWidth) {
    text = `${text.slice(0, -2)}…`;
  }
  context.fillText(text, x, y);
}

function drawWatermark(context: CanvasRenderingContext2D, width: number, height: number) {
  context.save();
  context.translate(width / 2, height / 2);
  context.rotate(-Math.PI / 5);
  context.font = "700 44px Arial, sans-serif";
  context.fillStyle = "rgba(190, 35, 55, 0.16)";
  context.textAlign = "center";
  for (let y = -height; y <= height; y += 180) {
    context.fillText("SAMPLE • DEMO • NOT A REAL PAYMENT", 0, y, width * 1.5);
  }
  context.restore();

  const bannerWidth = Math.min(width - 80, 800);
  roundedRect(
    context,
    (width - bannerWidth) / 2,
    height - 122,
    bannerWidth,
    70,
    18,
  );
  context.fillStyle = "#b42335";
  context.fill();
  context.fillStyle = "#ffffff";
  context.textAlign = "center";
  context.font = "700 27px Arial, sans-serif";
  context.fillText(
    "SAMPLE / DEMO • NOT A REAL PAYMENT",
    width / 2,
    height - 78,
    bannerWidth - 24,
  );
}

function drawGraphic(
  fields: GraphicFields,
  variation: number,
): { canvas: HTMLCanvasElement; width: number; height: number } {
  const { width, height } = aspectRatios[fields.aspectRatio];
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas rendering is unavailable in this browser.");

  const palette = styles[fields.style];
  const isFinancial = ["upi", "receipt", "invoice", "history", "bank", "qr"].includes(
    fields.category,
  );
  const categoryLabel =
    categories.find((category) => category.value === fields.category)?.label ??
    "Prompt graphic";
  const background = context.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, palette.pale);
  background.addColorStop(1, "#ffffff");
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);

  const centerX = width * (variation % 2 === 0 ? 0.78 : 0.22);
  context.globalAlpha = 0.32;
  context.fillStyle = palette.accent;
  context.beginPath();
  context.arc(centerX, height * 0.18, Math.min(width, height) * 0.14, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 0.17;
  context.fillStyle = "#ffffff";
  context.beginPath();
  context.arc(
    width - centerX,
    height * 0.26,
    Math.min(width, height) * 0.11,
    0,
    Math.PI * 2,
  );
  context.fill();
  context.globalAlpha = 1;

  const margin = Math.round(width * 0.085);
  const cardX = margin / 2;
  const cardWidth = width - margin;
  const cardY = Math.round(height * 0.1);
  const cardHeight = Math.round(height * 0.8);
  context.fillStyle = "rgba(255,255,255,0.93)";
  roundedRect(context, cardX, cardY, cardWidth, cardHeight, 34);
  context.fill();
  context.textAlign = "left";
  context.fillStyle = palette.accent;
  context.font = "700 19px Arial, sans-serif";
  context.fillText(categoryLabel.toUpperCase(), cardX + 55, cardY + 68);

  const title = fields.prompt.trim().split(/\r?\n/)[0] || "A bright idea";
  const titleFont = fields.category === "banner" ? 64 : 56;
  context.fillStyle = palette.dark;
  context.font = `700 ${titleFont}px Arial, sans-serif`;
  fitText(context, title, cardX + 55, cardY + 155, cardWidth - 110);
  context.fillStyle = "#475569";
  context.font = "24px Arial, sans-serif";
  fitText(
    context,
    fields.prompt.trim() || "A colorful graphic made from your prompt.",
    cardX + 55,
    cardY + 205,
    cardWidth - 110,
  );

  if (isFinancial) {
    const amount = Number(fields.amount);
    const formattedAmount = new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: fields.currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
    const detailsY = cardY + Math.round(cardHeight * 0.36);

    if (fields.category === "qr") {
      const qrSize = Math.min(300, cardWidth * 0.38);
      const qrX = (width - qrSize) / 2;
      const qrY = detailsY;
      context.fillStyle = "#ffffff";
      roundedRect(context, qrX - 18, qrY - 18, qrSize + 36, qrSize + 36, 16);
      context.fill();
      const cells = 21;
      const cell = qrSize / cells;
      context.fillStyle = palette.dark;
      const finders = [
        { row: 0, column: 0 },
        { row: 0, column: cells - 7 },
        { row: cells - 7, column: 0 },
      ];
      for (let row = 0; row < cells; row += 1) {
        for (let column = 0; column < cells; column += 1) {
          const finder = finders.find(
            (position) =>
              row >= position.row &&
              row < position.row + 7 &&
              column >= position.column &&
              column < position.column + 7,
          );
          if (finder) {
            const finderRow = row - finder.row;
            const finderColumn = column - finder.column;
            if (
              finderRow === 0 ||
              finderRow === 6 ||
              finderColumn === 0 ||
              finderColumn === 6 ||
              (finderRow >= 2 &&
                finderRow <= 4 &&
                finderColumn >= 2 &&
                finderColumn <= 4)
            ) {
              context.fillRect(
                qrX + column * cell,
                qrY + row * cell,
                Math.ceil(cell),
                Math.ceil(cell),
              );
            }
          } else if ((row * 17 + column * 13 + row * column) % 4 < 2) {
            context.fillRect(
              qrX + column * cell,
              qrY + row * cell,
              Math.ceil(cell),
              Math.ceil(cell),
            );
          }
        }
      }
      context.textAlign = "center";
      context.fillStyle = "#64748b";
      context.font = "600 16px Arial, sans-serif";
      context.fillText(
        "DECORATIVE PATTERN • NOT SCANNABLE",
        width / 2,
        qrY + qrSize + 54,
      );
    } else {
      const details = [
        ["AMOUNT", formattedAmount],
        ["FROM", fields.sender.trim()],
        [fields.category === "bank" ? "BENEFICIARY" : "TO", fields.receiver.trim()],
        [
          fields.category === "bank" ? "ACCOUNT" : "SAMPLE REFERENCE",
          fields.category === "bank"
            ? "Fictional account •••• 2468"
            : fields.transactionId.trim(),
        ],
        [
          "DATE",
          fields.dateTime
            ? new Intl.DateTimeFormat("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              }).format(new Date(fields.dateTime))
            : "Sample date",
        ],
      ];
      const rowHeight = Math.min(93, Math.round(cardHeight * 0.13));
      details.forEach(([label, value], index) => {
        const rowY = detailsY + index * rowHeight;
        if (index > 0) {
          context.strokeStyle = "#e2e8f0";
          context.beginPath();
          context.moveTo(cardX + 50, rowY - 34);
          context.lineTo(cardX + cardWidth - 50, rowY - 34);
          context.stroke();
        }
        context.textAlign = "left";
        context.fillStyle = "#64748b";
        context.font = "600 16px Arial, sans-serif";
        context.fillText(label, cardX + 55, rowY);
        context.fillStyle = "#0f172a";
        context.font = index === 0 ? "700 26px Arial, sans-serif" : "22px Arial, sans-serif";
        fitText(
          context,
          value,
          cardX + 55,
          rowY + 32,
          cardWidth - 110,
        );
      });
    }

    context.fillStyle = palette.pale;
    roundedRect(
      context,
      cardX + 45,
      cardY + cardHeight - 106,
      cardWidth - 90,
      60,
      14,
    );
    context.fill();
    context.textAlign = "center";
    context.fillStyle = palette.dark;
    context.font = "700 18px Arial, sans-serif";
    context.fillText("FICTIONAL DEMONSTRATION • NO PAYMENT WAS MADE", width / 2, cardY + cardHeight - 68);
  } else {
    const illustrationY = cardY + Math.round(cardHeight * 0.38);
    context.fillStyle = palette.accent;
    context.beginPath();
    context.arc(width / 2, illustrationY + 95, 118, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = palette.pale;
    context.beginPath();
    context.arc(width / 2 + 145, illustrationY + 40, 54, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = palette.dark;
    context.beginPath();
    context.moveTo(width / 2 - 200, illustrationY + 205);
    context.lineTo(width / 2, illustrationY - 42);
    context.lineTo(width / 2 + 205, illustrationY + 205);
    context.closePath();
    context.globalAlpha = 0.72;
    context.fill();
    context.globalAlpha = 1;
    context.fillStyle = "#ffffff";
    context.beginPath();
    context.arc(width / 2, illustrationY + 95, 32, 0, Math.PI * 2);
    context.fill();
    context.textAlign = fields.category === "banner" ? "center" : "left";
    context.fillStyle = "#475569";
    context.font = "22px Arial, sans-serif";
    const caption =
      fields.category === "illustration"
        ? "A geometric interpretation of your idea"
        : "Prompt-based layout • locally rendered template";
    context.fillText(caption, width / 2, cardY + cardHeight - 78);
  }

  if (isFinancial) drawWatermark(context, width, height);
  return { canvas, width, height };
}

export function PromptGraphicGenerator() {
  const [fields, setFields] = useState(initialFields);
  const [result, setResult] = useState<GraphicResult | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [generating, setGenerating] = useState(false);
  const [variation, setVariation] = useState(0);

  useEffect(
    () => () => {
      if (result) URL.revokeObjectURL(result.url);
    },
    [result],
  );

  function updateField<Key extends keyof GraphicFields>(
    key: Key,
    value: GraphicFields[Key],
  ) {
    setError("");
    setStatus("");
    setResult(null);
    setFields((current) => ({ ...current, [key]: value }));
  }

  async function generate() {
    setError("");
    setStatus("");
    if (!fields.prompt.trim()) {
      setError("Enter a prompt or graphic headline first.");
      return;
    }
    if (fields.prompt.length > 500) {
      setError("Keep the prompt to 500 characters or fewer.");
      return;
    }
    const isFinancial = ["upi", "receipt", "invoice", "history", "bank", "qr"].includes(
      fields.category,
    );
    const amount = Number(fields.amount);
    if (
      isFinancial &&
      (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000)
    ) {
      setError("Enter a sample amount greater than 0 and no more than 100,000,000.");
      return;
    }
    if (
      isFinancial &&
      (!fields.sender.trim() || !fields.receiver.trim())
    ) {
      setError("Enter fictional sender and receiver names.");
      return;
    }

    setGenerating(true);
    try {
      const { canvas, width, height } = drawGraphic(fields, variation);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((imageBlob) => {
          if (imageBlob) resolve(imageBlob);
          else reject(new Error("Your browser could not export a PNG image."));
        }, "image/png");
      });
      setResult({
        url: URL.createObjectURL(blob),
        width,
        height,
        alt: `${categories.find((category) => category.value === fields.category)?.label ?? "Graphic"}: ${fields.prompt.trim().slice(0, 120)}${isFinancial ? ", clearly watermarked SAMPLE and DEMO, not a real payment" : ""}`,
      });
      setVariation((current) => current + 1);
      setStatus(
        isFinancial
          ? "Watermarked sample PNG generated locally. It cannot verify or represent a real payment."
          : "Prompt-based graphic template generated locally.",
      );
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The graphic could not be generated.",
      );
    } finally {
      setGenerating(false);
    }
  }

  function clearAll() {
    setResult(null);
    setFields({ ...initialFields, prompt: "", amount: "", sender: "", receiver: "", transactionId: "", dateTime: "" });
    setError("");
    setStatus("");
    setVariation(0);
  }

  const financialCategories = ["upi", "receipt", "invoice", "history", "bank", "qr"];
  const isFinancial = financialCategories.includes(fields.category);

  return (
    <div className="space-y-6">
      <div
        role="note"
        className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm leading-6 text-blue-950 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-100"
      >
        <strong>Local template generator, not AI.</strong> It renders your prompt
        as text with geometric layouts in your browser; it does not use a model,
        external service, or generate semantic image content. All financial
        designs are generic, fictional, and carry a permanent SAMPLE / DEMO
        watermark embedded in the PNG.
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
        <section className="space-y-4" aria-labelledby="graphic-settings">
          <div>
            <h2
              id="graphic-settings"
              className="text-xl font-semibold text-slate-900 dark:text-white"
            >
              Prompt-to-graphic templates
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Create a locally rendered PNG poster, banner, illustration, or
              fictional payment UI sample.
            </p>
          </div>

          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Prompt or headline
            <textarea
              value={fields.prompt}
              onChange={(event) =>
                updateField("prompt", event.target.value.slice(0, 500))
              }
              maxLength={500}
              rows={3}
              placeholder="Example: A quiet morning in a mountain garden"
              className={`${fieldClass} resize-y`}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Graphic category
              <select
                value={fields.category}
                onChange={(event) =>
                  updateField("category", event.target.value as GraphicCategory)
                }
                className={fieldClass}
              >
                {categories.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Visual style
              <select
                value={fields.style}
                onChange={(event) =>
                  updateField("style", event.target.value as GraphicStyle)
                }
                className={fieldClass}
              >
                {Object.keys(styles).map((key) => (
                  <option key={key} value={key}>
                    {key === "sunset"
                      ? "Sunset"
                      : key === "monochrome"
                        ? "Monochrome"
                        : key[0].toUpperCase() + key.slice(1)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Aspect ratio
            <select
              value={fields.aspectRatio}
              onChange={(event) =>
                updateField("aspectRatio", event.target.value as AspectRatio)
              }
              className={fieldClass}
            >
              {Object.entries(aspectRatios).map(([key, ratio]) => (
                <option key={key} value={key}>
                  {ratio.label}
                </option>
              ))}
            </select>
          </label>

          {isFinancial && (
            <fieldset className="space-y-4 rounded-xl border border-amber-300 p-4 dark:border-amber-800">
              <legend className="px-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
                Fictional demo details
              </legend>
              <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Sample amount
                  <input
                    type="number"
                    min="0.01"
                    max="100000000"
                    step="0.01"
                    value={fields.amount}
                    onChange={(event) => updateField("amount", event.target.value)}
                    className={fieldClass}
                  />
                </label>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Currency
                  <select
                    value={fields.currency}
                    onChange={(event) =>
                      updateField("currency", event.target.value)
                    }
                    className={fieldClass}
                  >
                    <option value="INR">INR ₹</option>
                    <option value="USD">USD $</option>
                    <option value="EUR">EUR €</option>
                    <option value="GBP">GBP £</option>
                  </select>
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Sender (fictional)
                  <input
                    value={fields.sender}
                    maxLength={48}
                    onChange={(event) => updateField("sender", event.target.value)}
                    className={fieldClass}
                  />
                </label>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Receiver (fictional)
                  <input
                    value={fields.receiver}
                    maxLength={48}
                    onChange={(event) =>
                      updateField("receiver", event.target.value)
                    }
                    className={fieldClass}
                  />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Sample transaction ID
                  <input
                    value={fields.transactionId}
                    maxLength={48}
                    onChange={(event) =>
                      updateField("transactionId", event.target.value)
                    }
                    className={fieldClass}
                  />
                </label>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Sample date and time
                  <input
                    type="datetime-local"
                    value={fields.dateTime}
                    onChange={(event) =>
                      updateField("dateTime", event.target.value)
                    }
                    className={fieldClass}
                  />
                </label>
              </div>
            </fieldset>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
          {status && (
            <p
              role="status"
              className="text-sm text-emerald-700 dark:text-emerald-400"
            >
              {status}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void generate()}
              disabled={generating}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-violet-700 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-800 disabled:cursor-wait disabled:opacity-60"
            >
              {generating
                ? "Generating…"
                : result
                  ? "Regenerate"
                  : "Generate PNG"}
            </button>
            <button type="button" onClick={clearAll} className={buttonClass}>
              Clear all
            </button>
            {result && (
              <a
                href={result.url}
                download={
                  isFinancial ? "sample-demo-not-payment.png" : "prompt-graphic.png"
                }
                className={buttonClass}
              >
                Download PNG
              </a>
            )}
          </div>
        </section>

        <section aria-labelledby="graphic-preview">
          <h2
            id="graphic-preview"
            className="mb-3 text-xl font-semibold text-slate-900 dark:text-white"
          >
            Preview
          </h2>
          {result ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <Image
                src={result.url}
                alt={result.alt}
                width={result.width}
                height={result.height}
                unoptimized
                className="mx-auto max-h-[720px] w-auto max-w-full rounded-xl object-contain shadow-sm"
              />
            </div>
          ) : (
            <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 text-center dark:border-slate-700 dark:bg-slate-950">
              <span className="text-4xl" aria-hidden="true">
                ▧
              </span>
              <p className="mt-3 font-medium text-slate-800 dark:text-slate-100">
                Your graphic will appear here
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Financial mockups are permanently marked SAMPLE / DEMO.
              </p>
            </div>
          )}
          <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
            High-resolution PNG • Browser-only rendering • No files or prompts
            are uploaded
          </p>
        </section>
      </div>
    </div>
  );
}
