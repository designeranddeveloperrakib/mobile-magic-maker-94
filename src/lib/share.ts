/**
 * Progress sharing (ARD Section 23). Sharing is always manually initiated.
 * Generates an attractive share-card image on a canvas and shares it via the
 * Web Share API; falls back to text sharing or a download.
 */

export type ShareLine = { label: string; value: string; accent?: boolean };

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

async function renderCard(title: string, lines: ShareLine[]): Promise<Blob | null> {
  const W = 1080;
  const lineH = 96;
  const padTop = 360;
  const H = padTop + lines.length * lineH + 160;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#0f172a");
  grad.addColorStop(1, "#1e1b4b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#6366f1";
  ctx.fillRect(0, 0, W, 18);

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#a5b4fc";
  ctx.font = "600 44px system-ui, sans-serif";
  ctx.fillText("CHALLENGE 365", 80, 150);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 76px system-ui, sans-serif";
  ctx.fillText(title, 80, 250);

  let y = padTop;
  for (const line of lines) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "44px system-ui, sans-serif";
    ctx.fillText(line.label, 80, y);
    ctx.fillStyle = line.accent ? "#34d399" : "#f8fafc";
    ctx.font = "700 52px system-ui, sans-serif";
    const valueWidth = ctx.measureText(line.value).width;
    ctx.fillText(line.value, W - 80 - valueWidth, y);
    y += lineH;
  }

  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 2;
  roundRect(ctx, 80, H - 130, W - 160, 2, 1);
  ctx.stroke();
  ctx.fillStyle = "#64748b";
  ctx.font = "36px system-ui, sans-serif";
  ctx.fillText("365 days · 4 goals · daily discipline", 80, H - 70);

  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
}

/** Share a progress card as an image when supported, otherwise share text. */
export async function shareProgress(title: string, lines: ShareLine[]): Promise<void> {
  const textLines = lines.map((l) => `${l.label}: ${l.value}`).join("\n");
  const text = `Challenge 365 — ${title}\n\n${textLines}\n\n365 days · 4 goals · daily discipline`;

  const blob = await renderCard(title, lines);
  if (blob && navigator.canShare) {
    const file = new File([blob], "challenge365-share.png", { type: "image/png" });
    try {
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: `Challenge 365 — ${title}` });
        return;
      }
    } catch {
      // user cancelled or unsupported — fall through to text
    }
  }

  if (navigator.share) {
    try {
      await navigator.share({ title: `Challenge 365 — ${title}`, text });
      return;
    } catch {
      // fall through to clipboard
    }
  }

  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // give up silently
  }
}
