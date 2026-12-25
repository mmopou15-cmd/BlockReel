import { CaptionStyle } from '../types';

export function drawCaptionOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  caption: string,
  style: CaptionStyle,
  showWatermark: boolean,
  watermarkText: string,
  accentHex: string,
  highlightWord?: string
): void {
  if (showWatermark && watermarkText.trim()) {
    ctx.save();
    ctx.font = `700 ${Math.round(width * 0.032)}px "Outfit", system-ui, sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.fillText(watermarkText, width - width * 0.05 + 1.5, height * 0.038 + 1.5);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(watermarkText, width - width * 0.05, height * 0.038);
    ctx.restore();
  }

  const text = caption.trim();
  if (!text || style === 'none') return;

  ctx.save();
  const maxWidth = width * 0.86;

  const fontSize =
    style === 'shorts_highlight'
      ? Math.round(width * 0.072)
      : style === 'bold_impact'
      ? Math.round(width * 0.068)
      : style === 'subtitle_bar'
      ? Math.round(width * 0.044)
      : Math.round(width * 0.042);

  ctx.font = `${style === 'shorts_highlight' ? 800 : style === 'bold_impact' ? 700 : 600} ${fontSize}px "Outfit", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Wrap lines cleanly
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const lineHeight = fontSize * 1.2;
  const blockHeight = lines.length * lineHeight;
  const centerY =
    style === 'shorts_highlight'
      ? height * 0.72
      : style === 'bold_impact'
      ? height * 0.78
      : style === 'subtitle_bar'
      ? height * 0.81
      : height * 0.86;

  if (style === 'shorts_highlight') {
    const targetLower = (highlightWord || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    ctx.textAlign = 'left';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(8, Math.round(fontSize * 0.24));

    lines.forEach((ln, lineIdx) => {
      const y = centerY - blockHeight / 2 + lineHeight * (lineIdx + 0.5);
      const lnWords = ln.split(' ');
      const spaceW = ctx.measureText(' ').width;
      const totalW = lnWords.reduce((acc, w) => acc + ctx.measureText(w).width, 0) + spaceW * Math.max(0, lnWords.length - 1);
      let cursorX = (width - totalW) / 2;

      lnWords.forEach((word) => {
        const clean = word.toLowerCase().replace(/[^a-z0-9]/g, '');
        const isPop = targetLower ? clean === targetLower : word === word.toUpperCase() && word.length > 2;
        ctx.strokeStyle = '#090A0E';
        ctx.strokeText(word, cursorX, y);
        ctx.fillStyle = isPop ? '#FFE500' : '#FFFFFF';
        ctx.fillText(word, cursorX, y);
        cursorX += ctx.measureText(word).width + spaceW;
      });
    });
  } else if (style === 'subtitle_bar') {
    let widest = 0;
    for (const l of lines) {
      widest = Math.max(widest, ctx.measureText(l).width);
    }
    const padX = width * 0.045;
    const padY = height * 0.016;
    const boxW = widest + padX * 2;
    const boxH = blockHeight + padY * 2;
    const bx = (width - boxW) / 2;
    const by = centerY - boxH / 2;

    ctx.fillStyle = 'rgba(12, 14, 18, 0.82)';
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, Math.round(width * 0.022));
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    lines.forEach((l, i) => {
      const y = centerY - blockHeight / 2 + lineHeight * (i + 0.5);
      ctx.fillText(l, width / 2, y);
    });
  } else if (style === 'bold_impact') {
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(6, Math.round(fontSize * 0.22));
    lines.forEach((l, i) => {
      const y = centerY - blockHeight / 2 + lineHeight * (i + 0.5);
      ctx.strokeStyle = 'rgba(10, 12, 16, 0.92)';
      ctx.strokeText(l, width / 2, y);
      ctx.fillStyle = i === lines.length - 1 ? '#fef08a' : '#ffffff';
      ctx.fillText(l, width / 2, y);
    });
    const underlineW = width * 0.14;
    ctx.fillStyle = accentHex;
    ctx.fillRect((width - underlineW) / 2, centerY + blockHeight / 2 + 8, underlineW, 4);
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    lines.forEach((l, i) => {
      const y = centerY - blockHeight / 2 + lineHeight * (i + 0.5);
      ctx.fillText(l, width / 2 + 2, y + 2);
    });
    ctx.fillStyle = '#f1f5f9';
    lines.forEach((l, i) => {
      const y = centerY - blockHeight / 2 + lineHeight * (i + 0.5);
      ctx.fillText(l, width / 2, y);
    });
  }

  ctx.restore();
}
