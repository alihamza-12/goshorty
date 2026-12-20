"use strict";
/* eslint @typescript-eslint/no-require-imports: off */

/**
 * CERTIFICATE OF MOTOR INSURANCE — A4, KGM branded, 2 pages.
 *
 * Layout is a direct reproduction of the KGM / CDL certificate supplied by
 * GoShorty:
 *   - page 1 is a light-grey sheet (0.92 grey) enclosed by a 0.89pt frame;
 *   - sections 1-6 and the document-number strip are WHITE boxes, each filled
 *     with the diagonal tiled "MR <INSURED> <REG>" watermark and outlined with
 *     a 0.53pt hairline;
 *   - page 2 is a single grey panel carrying the English/French/German/Spanish
 *     green-card wording.
 *
 * Every measurement below is in PDF points, taken from the source document, so
 * the output lines up with the original to within a tenth of a point. All the
 * circled fields (policy number, dates, names, registration, excess code) are
 * still driven by the policy data.
 */

const PDFKitModule = require("pdfkit");
const PDFDocument = PDFKitModule.default || PDFKitModule;
const {
  PAGE, FONT, COLOR, asset, longDate, scheduleStamp,
  drawRunningHead, drawUnderwriterFootnotes, registerFonts,
} = require("../lib/layout");
const {
  CERTIFICATE_PERSONS_PREAMBLE, CERTIFICATE_USE, CERTIFICATE_CERTIFY,
  CERTIFICATE_CHANGE, CERTIFICATE_EUROPE_LINES,
} = require("../lib/content");

const SHEET_GREY = "#EBEBEB";   // 0.9216 grey — the page-1 body colour
const WATERMARK_GREY = "#A6A6A6";
// Measured from the tiled bitmap in the source certificate: 4.2pt type, lines
// every 8.4pt, and each line slid one pitch along itself so the repeat is
// periodic straight down the page.
const WATERMARK_FONT_SIZE = 6.3;
const WATERMARK_PITCH = 8.4;
const WATERMARK_TRACKING = 1.15;

/* ------------------------------------------------------------------ *
 * Geometry of the framed page (identical on both pages)
 * ------------------------------------------------------------------ */
const FRAME = { x: 22.6, y: 78.52, w: 546.89, h: 642.89, lw: 0.89 };

/**
 * Hairline-outlined panels. `w`/`h` are the visible box; the border is drawn
 * inside it at 0.53pt, as in the source.
 */
const PANELS = {
  docNumber: { x: 40.3, y: 146.86, w: 508.36, h: 21.88 },
  section1: { x: 40.3, y: 183.81, w: 507.88, h: 21.42 },
  section2: { x: 40.77, y: 218.86, w: 507.41, h: 22.37 },
  section3: { x: 40.77, y: 264.46, w: 187.73, h: 22.36 },
  section4: { x: 360.94, y: 264.46, w: 187.72, h: 22.36 },
  section5: { x: 40.77, y: 299.98, w: 507.41, h: 108.52 },
  section6: { x: 41.26, y: 421.41, w: 506.45, h: 108.29 },
};

/* ------------------------------------------------------------------ *
 * Watermark
 * ------------------------------------------------------------------ */

/**
 * Fills `panel` with the diagonal, tiled "MR <NAME> <REG>" watermark that the
 * real certificate carries. Lines run bottom-left to top-right at 45 degrees,
 * each row is offset sideways so the repeat reads as a brick pattern, and the
 * whole lot is clipped to the panel so nothing bleeds over the border.
 */
/**
 * Paints the panel white and fills it with the diagonal, tiled
 * "MR <NAME> <REG>" watermark that the real certificate carries.
 *
 * The lattice is anchored to the page (not the panel) so every panel shows the
 * same continuous pattern, exactly like the single tiled bitmap the source
 * document uses. Lines run at 45 degrees bottom-left to top-right, and each
 * line is slid one pitch along itself, which is what makes the repeat line up
 * vertically down the page.
 */
const WATERMARK_ORIGIN = { x: PAGE.width / 2, y: PAGE.height / 2 };

const paintPanel = (doc, panel, watermarkText, origin) => {
  const { x, y, w, h } = panel;
  const anchor = origin || WATERMARK_ORIGIN;

  doc.save();
  doc.rect(x, y, w, h).fill("#FFFFFF");

  const phrase = `${watermarkText} `;
  if (phrase.trim()) {
    doc.font(FONT.reg).fontSize(WATERMARK_FONT_SIZE);
    const period = doc.widthOfString(phrase, { characterSpacing: WATERMARK_TRACKING });

    doc.save();
    doc.rect(x, y, w, h).clip();

    const ux = Math.SQRT1_2;   // unit vector along the 45deg text line
    const uy = -Math.SQRT1_2;
    const vx = Math.SQRT1_2;   // unit vector across the lines
    const vy = Math.SQRT1_2;

    const cx = anchor.x;
    const cy = anchor.y;
    const reach = Math.max(
      Math.hypot(x - cx, y - cy),
      Math.hypot(x + w - cx, y - cy),
      Math.hypot(x - cx, y + h - cy),
      Math.hypot(x + w - cx, y + h - cy),
    ) + period;
    const rows = Math.ceil(reach / WATERMARK_PITCH) + 1;
    const copies = Math.ceil((reach * 2) / period) + 2;
    const line = phrase.repeat(copies);

    doc.fillColor(WATERMARK_GREY);
    for (let row = -rows; row <= rows; row += 1) {
      const v = row * WATERMARK_PITCH;
      // Slide each line one pitch along itself (matches the source bitmap, and
      // keeps the pattern periodic vertically without a visible seam).
      const phase = (((-row * WATERMARK_PITCH) % period) + period) % period;
      const u = -reach - phase;
      const ox = cx + ux * u + vx * v;
      const oy = cy + uy * u + vy * v;
      doc.save()
        .translate(ox, oy)
        .rotate(-45)
        .font(FONT.reg)
        .fontSize(WATERMARK_FONT_SIZE)
        .fillColor(WATERMARK_GREY)
        .text(line, 0, 0, { lineBreak: false, characterSpacing: WATERMARK_TRACKING })
        .restore();
    }
    doc.restore();
  }

  doc.restore();
  doc.lineWidth(0.53).strokeColor(COLOR.black).rect(x, y, w, h).stroke();
};

/* ------------------------------------------------------------------ *
 * Text helpers
 * ------------------------------------------------------------------ */

/**
 * Draws one line of text with its EXACT baseline at `baseline` (PDF "top"
 * coordinates). pdfkit positions text by its ascender, so the offset is
 * derived from the font's own metrics instead of guessed.
 */
const pickFont = (options) => {
  if (options.oblique) return FONT.oblique;
  return options.bold ? FONT.bold : FONT.reg;
};

const textAtBaseline = (doc, text, x, baseline, options = {}) => {
  const size = options.size || 8;
  const font = pickFont(options);
  doc.font(font).fontSize(size);
  const ascender = doc._font.ascender / 1000; // pdfkit keeps the raw AFM value
  const y = baseline - ascender * size;
  doc.fillColor(options.color || COLOR.black);
  doc.text(text, x, y, {
    lineBreak: false,
    characterSpacing: options.characterSpacing || 0,
  });
};

/** Draws a run of text and returns the x where the next run should start. */
const textRun = (doc, text, x, baseline, options = {}) => {
  textAtBaseline(doc, text, x, baseline, options);
  return x + measure(doc, text, options);
};

/** Small text width helper matching the renderer exactly. */
const measure = (doc, text, options = {}) => {
  const size = options.size || 8;
  doc.font(pickFont(options)).fontSize(size);
  return doc.widthOfString(text, { characterSpacing: options.characterSpacing || 0 });
};

/* ------------------------------------------------------------------ *
 * Page 1
 * ------------------------------------------------------------------ */

const buildPageOne = (doc, policy, options) => {
  // Grey sheet, then the black frame on top of it.
  doc.rect(FRAME.x, FRAME.y, FRAME.w, FRAME.h).fill(SHEET_GREY);
  doc.lineWidth(FRAME.lw).strokeColor(COLOR.black)
    .rect(FRAME.x, FRAME.y, FRAME.w, FRAME.h).stroke();

  // Excess code — top right, sits on the grey sheet above the title.
  textAtBaseline(doc, policy.excessCode, 510.24, 94.08, { size: 8, bold: true });

  // Title block.
  textAtBaseline(doc, "CERTIFICATE OF MOTOR INSURANCE", 161.28, 108.2, {
    size: 14.4, bold: true, characterSpacing: -0.057,
  });
  // Underwriter name under the title, at the exact x the source prints it.
  textAtBaseline(doc, policy.underwriter, 282.96, 132.75, {
    size: 10, bold: true, characterSpacing: -0.057,
  });

  const watermarkText = `${policy.insured.name} ${policy.vehicle.registration}`.trim().toUpperCase();

  /* ---- Document number / date issued strip ---- */
  paintPanel(doc, PANELS.docNumber, watermarkText);
  textAtBaseline(doc, "Document Number", 46.8, 160.32, { size: 8, characterSpacing: 0.028 });
  textAtBaseline(doc, policy.policyNumber, 124.72, 160.7, { size: 8, bold: true });
  textAtBaseline(doc, "Date Issued", 414.0, 160.32, { size: 8, characterSpacing: 0.028 });
  textAtBaseline(doc, longDate(policy.issuedAt), 464.88, 160.7, { size: 8, bold: true });

  /* ---- 1. Registration mark ---- */
  textAtBaseline(doc, "1.", 33.12, 179.28, { size: 8, characterSpacing: 0.028 });
  textAtBaseline(doc, "Registration Mark of Vehicle", 48.48, 179.28, { size: 8, characterSpacing: 0.028 });
  paintPanel(doc, PANELS.section1, watermarkText);
  textAtBaseline(doc, policy.vehicle.registration, 62.36, 198.26, { size: 8, bold: true });

  /* ---- 2. Name of insured ---- */
  textAtBaseline(doc, "2.", 32.64, 215.76, { size: 8, characterSpacing: 0.028 });
  textAtBaseline(doc, "Name of Insured", 48.0, 215.52, { size: 8, characterSpacing: 0.028 });
  paintPanel(doc, PANELS.section2, watermarkText);
  textAtBaseline(doc, policy.insured.name, 62.36, 233.83, { size: 8, bold: true });

  /* ---- 3. Effective date ---- */
  textAtBaseline(doc, "3.", 32.64, 252.24, { size: 8, characterSpacing: 0.028 });
  textAtBaseline(doc, "Effective Date of the Commencement of Insurance", 47.76, 252.24, {
    size: 8, characterSpacing: 0.028,
  });
  textAtBaseline(doc, "for the Purposes of the Relevant Law", 47.76, 259.92, {
    size: 8, characterSpacing: 0.028,
  });

  /* ---- 4. Date of expiry ---- */
  textAtBaseline(doc, "4.", 352.08, 260.4, { size: 8, characterSpacing: 0.028 });
  textAtBaseline(doc, "Date of Expiry of Insurance", 364.56, 260.16, { size: 8, characterSpacing: 0.028 });

  paintPanel(doc, PANELS.section3, watermarkText);
  paintPanel(doc, PANELS.section4, watermarkText);
  textAtBaseline(doc, scheduleStamp(policy.startDate, policy.startTime), 62.36, 279.19, {
    size: 8, bold: true,
  });
  textAtBaseline(doc, scheduleStamp(policy.endDate, policy.endTime), 382.68, 279.19, {
    size: 8, bold: true,
  });

  /* ---- 5. Persons entitled to drive ---- */
  textAtBaseline(doc, "5.", 32.64, 296.16, { size: 8, characterSpacing: 0.028 });
  textAtBaseline(doc, "Person or Persons Entitled to Drive", 47.76, 296.16, {
    size: 8, characterSpacing: 0.028,
  });
  paintPanel(doc, PANELS.section5, watermarkText);
  let personsBaseline = 310.8;
  for (const line of CERTIFICATE_PERSONS_PREAMBLE) {
    textAtBaseline(doc, line, 47.52, personsBaseline, { size: 8, characterSpacing: 0.028 });
    personsBaseline += 8.64;
  }
  let namedBaseline = 328.78;
  textAtBaseline(doc, policy.insured.name, 62.36, namedBaseline, { size: 8, bold: true });
  for (const driver of policy.drivers) {
    namedBaseline += 8.64;
    textAtBaseline(doc, driver, 62.36, namedBaseline, { size: 8, bold: true });
  }

  /* ---- 6. Limitations to use ---- */
  textAtBaseline(doc, "6.", 32.64, 418.08, { size: 8, characterSpacing: 0.028 });
  textAtBaseline(doc, "Limitations to Use subject to the Exclusions Below", 47.76, 418.08, {
    size: 8, characterSpacing: 0.028,
  });
  paintPanel(doc, PANELS.section6, watermarkText);

  const useClause = policy.permittedUse === "pleasure" ? CERTIFICATE_USE.pleasure : CERTIFICATE_USE.business;
  let useBaseline = 436.49;
  useClause.forEach((line, index) => {
    textAtBaseline(doc, line, 62.36, useBaseline, {
      size: 8, bold: true, characterSpacing: index === 0 ? -0.055 : 0,
    });
    useBaseline += 10;
  });
  useBaseline += 10;
  for (const line of CERTIFICATE_USE.exclusions) {
    textAtBaseline(doc, line, 62.36, useBaseline, { size: 8, bold: true });
    useBaseline += 10;
  }

  /* ---- Legal block (still on the grey sheet) ---- */
  textAtBaseline(doc, CERTIFICATE_CERTIFY.laser, 43.2, 545.04, {
    size: 8, bold: true, characterSpacing: -0.142,
  });
  // Rule above and below the "laser printer" line, as in the source.
  doc.lineWidth(0.53).strokeColor(COLOR.black);
  doc.moveTo(42.7, 535.89).lineTo(546.48, 535.89).stroke();
  doc.moveTo(43.41, 549.09).lineTo(547.44, 549.09).stroke();

  textAtBaseline(doc, "CERTIFICATE OF MOTOR INSURANCE", 43.68, 564.75, {
    size: 10, bold: true, characterSpacing: -0.057,
  });
  textAtBaseline(doc, CERTIFICATE_CERTIFY.line1, 43.68, 573.6, { size: 8, characterSpacing: 0.028 });
  textAtBaseline(doc, CERTIFICATE_CERTIFY.line2, 43.68, 582.0, { size: 8, characterSpacing: 0.028 });
  textAtBaseline(doc, CERTIFICATE_CERTIFY.signatory, 43.68, 595.92, {
    size: 8, characterSpacing: 0.028,
  });
  textAtBaseline(doc, policy.underwriter, 43.2, 605.28, { size: 8, characterSpacing: -0.142 });

  // Scanned signature + KGM logo, at the source positions.
  doc.image(asset("signature.png"), 44.03, 615.75, { width: 114.48 });
  doc.image(asset("kgm-logo.png"), 421.52, 625.0, { width: 103.2 });

  textAtBaseline(doc, CERTIFICATE_CERTIFY.signName, 43.2, 659.04, {
    size: 8, oblique: true, characterSpacing: 0.085,
  });
  textAtBaseline(doc, CERTIFICATE_CERTIFY.signRole, 43.2, 669.84, {
    size: 8, oblique: true, characterSpacing: 0.085,
  });

  textAtBaseline(doc, CERTIFICATE_CERTIFY.advice, 44.64, 688.32, {
    size: 8, bold: true, characterSpacing: -0.269,
  });
  textAtBaseline(doc, CERTIFICATE_CERTIFY.note, 43.68, 698.16, {
    size: 8, bold: true, characterSpacing: -0.269,
  });
  textAtBaseline(
    doc,
    "WARNING - Ensure that the use shown in Section 6 above meets your requirements - if not consult your Broker or Agent.When the use is",
    44.64, 708.48, { size: 8, bold: true, characterSpacing: -0.269 },
  );
  textAtBaseline(
    doc,
    "limited to driving to and from work by the Insured and Spouse driving to and from work by any other person is not covered.",
    88.08, 715.44, { size: 8, bold: true, characterSpacing: -0.269 },
  );

  /* ---- Outside the frame: change of vehicle / transfer of interest ---- */
  textAtBaseline(doc, CERTIFICATE_CHANGE.changeTitle, 44.16, 730.32, {
    size: 8, bold: true, characterSpacing: -0.269,
  });
  textAtBaseline(doc, CERTIFICATE_CHANGE.changeBodyLine1, 44.16, 739.2, {
    size: 8, characterSpacing: 0.028,
  });
  textAtBaseline(doc, CERTIFICATE_CHANGE.changeBodyLine2, 44.4, 746.16, {
    size: 8, characterSpacing: 0.028,
  });
  textAtBaseline(doc, CERTIFICATE_CHANGE.changeBodyLine3, 44.88, 753.84, {
    size: 8, characterSpacing: 0.028,
  });
  textAtBaseline(doc, CERTIFICATE_CHANGE.transferTitle, 44.4, 762.72, {
    size: 8, bold: true, characterSpacing: -0.269,
  });
  textAtBaseline(doc, CERTIFICATE_CHANGE.transferBodyLine1, 44.4, 771.12, {
    size: 8, characterSpacing: 0.028,
  });
  textAtBaseline(doc, CERTIFICATE_CHANGE.transferBodyLine2, 44.4, 776.64, {
    size: 8, characterSpacing: 0.028,
  });

  drawUnderwriterFootnotes(doc, 798.74);
};

/* ------------------------------------------------------------------ *
 * Page 2 — green-card wording on a grey panel
 * ------------------------------------------------------------------ */

const EUROPE_BASELINES = [
  109.23, 120.99, 134.92, 147.87,
  218.92, 230.67, 242.43, 255.39, 268.36,
  339.16, 350.91, 362.91, 374.68, 388.59, 401.56,
  472.59, 484.35, 496.12, 509.07, 522.03,
];

const buildPageTwo = (doc) => {
  doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
  doc.rect(32.4, 24.72, 522.48, 797.76).fill(SHEET_GREY);
  doc.lineWidth(0.53).strokeColor(COLOR.black)
    .rect(32.4, 24.72, 522.48, 797.76).stroke();

  CERTIFICATE_EUROPE_LINES.forEach((text, index) => {
    textAtBaseline(doc, text, 55.92, EUROPE_BASELINES[index], { size: 10, bold: true });
  });
};

/* ------------------------------------------------------------------ *
 * Document
 * ------------------------------------------------------------------ */

const buildCertificate = (policy, options = {}) => {
  const documentName = options.documentName || "A_KGPCXCRT";
  const doc = registerFonts(new PDFDocument({
    size: "A4",
    margins: { top: 0, bottom: 0, left: 0, right: 0 },
    info: {
      Title: `Certificate of Motor Insurance - ${policy.policyNumber}`,
      Author: "GoShorty",
      Subject: "KGM Short Period Private Car Insurance",
      Creator: "cuvva-backend/goshorty-pdf",
    },
    autoFirstPage: false,
  }));

  doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
  drawRunningHead(doc, policy, { variant: "Short Period", documentName });
  buildPageOne(doc, policy, options);
  buildPageTwo(doc);

  return doc;
};

module.exports = { buildCertificate };
