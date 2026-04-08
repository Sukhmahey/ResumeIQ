import jsPDF from "jspdf";
import { ProposedResume } from "@/types/analysis";
import { ResumePersonalInfo } from "@/types/profile";
import { formatDateRange, formatEducationDegreeLine } from "./format";
import {
  buildApplicationDownloadStem,
  type ApplicationFileNameContext,
} from "./applicationPdfFilename";

export type { ApplicationFileNameContext };

const MARGIN = 19.05; // 0.75in
const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const BOTTOM_MARGIN = PAGE_HEIGHT - MARGIN;
const LINE_HEIGHT = 4.5;
const ENTRY_GAP = 3;
const BULLET_CHAR = "\u2022";
const BULLET_INDENT = 5;

function wrapText(doc: jsPDF, text: string, maxWidth: number): string[] {
  return doc.splitTextToSize(text, maxWidth);
}

export interface PdfSectionOptions {
  includeSkills?: boolean;
  includeProjects?: boolean;
  includeCertifications?: boolean;
  excludedExperiences?: Set<number>;
  isTechJob?: boolean;
  /** Used for download filenames: Name_CompanyAbbr_RoleAbbr_*.pdf */
  fileNameContext?: ApplicationFileNameContext;
}

function buildPdfDoc(
  resume: ProposedResume,
  profile: ResumePersonalInfo,
  options: PdfSectionOptions = {},
): jsPDF {
  const { includeSkills = true, includeProjects = true, includeCertifications = true, excludedExperiences, isTechJob = false } = options;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  let y = MARGIN;

  function ensureSpace(needed: number) {
    if (y + needed > BOTTOM_MARGIN) {
      doc.addPage();
      y = MARGIN;
    }
  }

  function renderWrapped(text: string, x: number, maxWidth: number) {
    const lines = wrapText(doc, text, maxWidth);
    lines.forEach((line) => {
      ensureSpace(LINE_HEIGHT);
      doc.text(line, x, y);
      y += LINE_HEIGHT;
    });
  }

  function renderBullet(text: string) {
    const textX = MARGIN + BULLET_INDENT;
    const textWidth = CONTENT_WIDTH - BULLET_INDENT;
    const lines = wrapText(doc, text, textWidth);
    const totalHeight = lines.length * LINE_HEIGHT;
    ensureSpace(Math.min(totalHeight, LINE_HEIGHT * 2));

    doc.text(BULLET_CHAR, MARGIN, y);
    lines.forEach((line) => {
      ensureSpace(LINE_HEIGHT);
      doc.text(line, textX, y);
      y += LINE_HEIGHT;
    });
  }

  function estimateBulletHeight(text: string): number {
    const textWidth = CONTENT_WIDTH - BULLET_INDENT;
    return wrapText(doc, text, textWidth).length * LINE_HEIGHT;
  }

  /** Left text wraps within (content width − right column). Right text only on first line. */
  function renderLeftWithRightDate(
    leftText: string,
    rightText: string,
    leftFont: "bold" | "normal",
    lineStep = 5,
    rightStyle?: { fontSize: number; r: number; g: number; b: number },
  ) {
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    doc.setFont("helvetica", leftFont);
    let rightCol = 0;
    if (rightText.trim()) {
      const rs = rightStyle?.fontSize ?? 10;
      doc.setFontSize(rs);
      doc.setFont("helvetica", "normal");
      rightCol = Math.min(doc.getTextWidth(rightText) + 4, CONTENT_WIDTH * 0.42);
      doc.setFontSize(10);
      doc.setFont("helvetica", leftFont);
    }
    const maxLeftW = CONTENT_WIDTH - rightCol;
    const lines = wrapText(doc, leftText, maxLeftW);
    lines.forEach((line, idx) => {
      ensureSpace(lineStep);
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(10);
      doc.setFont("helvetica", leftFont);
      doc.text(line, MARGIN, y);
      if (idx === 0 && rightText.trim()) {
        doc.setFont("helvetica", "normal");
        const rs = rightStyle?.fontSize ?? 10;
        doc.setFontSize(rs);
        if (rightStyle) {
          doc.setTextColor(rightStyle.r, rightStyle.g, rightStyle.b);
        }
        doc.text(rightText, PAGE_WIDTH - MARGIN, y, { align: "right" });
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(10);
      }
      y += lineStep;
    });
  }

  // ── Header ──
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(profile.fullName, PAGE_WIDTH / 2, y, { align: "center" });
  y += 7;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const contactParts: string[] = [];
  if (profile.email) contactParts.push(profile.email);
  if (profile.phone) contactParts.push(profile.phone);
  const location = [profile.city, profile.province, profile.country]
    .filter(Boolean)
    .join(", ");
  if (location) contactParts.push(location);
  if (profile.linkedin) contactParts.push(profile.linkedin);
  if (isTechJob && profile.github) contactParts.push(profile.github);
  if (isTechJob && profile.portfolio) contactParts.push(profile.portfolio);

  if (contactParts.length > 0) {
    const contactLine = contactParts.join("  |  ");
    const contactLines = wrapText(doc, contactLine, CONTENT_WIDTH);
    contactLines.forEach((line) => {
      doc.text(line, PAGE_WIDTH / 2, y, { align: "center" });
      y += LINE_HEIGHT;
    });
  }
  y += ENTRY_GAP;

  function drawSectionHeader(title: string) {
    ensureSpace(14);
    doc.setDrawColor(0);
    doc.setLineWidth(0.3);
    doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);
    y += 5;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(title.toUpperCase(), MARGIN, y);
    y += 6;
  }

  // ── Summary ──
  if (resume.summary) {
    drawSectionHeader("Professional Summary");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    renderWrapped(resume.summary, MARGIN, CONTENT_WIDTH);
    y += ENTRY_GAP;
  }

  // ── Work Experience ──
  const visibleExperiences = resume.workExperience.filter((_, i) => !excludedExperiences?.has(i));
  if (visibleExperiences.length > 0) {
    drawSectionHeader("Work Experience");

    visibleExperiences.forEach((w) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const dateStr = formatDateRange(w.startDate, w.endDate, w.current);
      const dateCol = Math.min(doc.getTextWidth(dateStr) + 4, CONTENT_WIDTH * 0.42);
      doc.setFont("helvetica", "bold");
      const roleLines = wrapText(doc, w.role, CONTENT_WIDTH - dateCol);
      const headerHeight = Math.max(10, roleLines.length * 5);
      const firstBulletH =
        w.bullets.length > 0 ? estimateBulletHeight(w.bullets[0]) : 0;
      ensureSpace(headerHeight + firstBulletH);

      renderLeftWithRightDate(w.role, dateStr, "bold", 5);

      doc.setFont("helvetica", "italic");
      doc.setFontSize(10);
      const wLocation = [w.city, w.country].filter(Boolean).join(", ");
      const companyLine = wLocation
        ? `${w.company}, ${wLocation}`
        : w.company;
      const companyLines = wrapText(doc, companyLine, CONTENT_WIDTH);
      companyLines.forEach((line) => {
        ensureSpace(5);
        doc.text(line, MARGIN, y);
        y += 5;
      });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      w.bullets.forEach((bullet) => renderBullet(bullet));
      y += ENTRY_GAP;
    });
  }

  // ── Skills ──
  if (includeSkills && resume.skills.length > 0) {
    drawSectionHeader("Skills");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    renderWrapped(resume.skills.join(", "), MARGIN, CONTENT_WIDTH);
    y += ENTRY_GAP;
  }

  // ── Education ──
  if (resume.education.length > 0) {
    drawSectionHeader("Education");

    resume.education.forEach((e) => {
      const eduDateStr =
        e.startDate || e.endDate
          ? formatDateRange(e.startDate ?? "", e.endDate, false)
          : e.graduationYear;
      const degreeLine = formatEducationDegreeLine(e.degree, e.field);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const dateCol = Math.min(doc.getTextWidth(eduDateStr) + 4, CONTENT_WIDTH * 0.42);
      const degreeLines = wrapText(doc, degreeLine, CONTENT_WIDTH - dateCol);
      const eduLocation = [e.city, e.country].filter(Boolean).join(", ");
      const institutionLine = eduLocation
        ? `${e.institution}, ${eduLocation}`
        : e.institution;
      doc.setFont("helvetica", "italic");
      const instLines = wrapText(doc, institutionLine, CONTENT_WIDTH);
      doc.setFont("helvetica", "bold");
      const entryHeight =
        degreeLines.length * 5 +
        instLines.length * 5 +
        (e.gpa?.trim() ? 5 : 0) +
        1;
      ensureSpace(entryHeight);

      renderLeftWithRightDate(degreeLine, eduDateStr, "bold", 5);

      doc.setFont("helvetica", "italic");
      doc.setFontSize(10);
      instLines.forEach((line) => {
        ensureSpace(5);
        doc.text(line, MARGIN, y);
        y += 5;
      });

      if (e.gpa?.trim()) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text(`GPA: ${e.gpa.trim()}`, MARGIN, y);
        y += 5;
      }
      y += 1;
    });
  }

  // ── Projects ──
  if (includeProjects && resume.projects.length > 0) {
    drawSectionHeader("Projects");

    resume.projects.forEach((p) => {
      const bullets = p.bullets ?? [];
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      const urlReserve = p.url
        ? Math.min(
            (() => {
              doc.setFontSize(9);
              doc.setFont("helvetica", "normal");
              const w = doc.getTextWidth(p.url) + 4;
              doc.setFontSize(10);
              doc.setFont("helvetica", "bold");
              return w;
            })(),
            CONTENT_WIDTH * 0.42,
          )
        : 0;
      const nameLineCount = wrapText(
        doc,
        p.name,
        CONTENT_WIDTH - urlReserve,
      ).length;
      const headerHeight = nameLineCount * 5;
      const descHeight = p.description
        ? wrapText(doc, p.description, CONTENT_WIDTH).length * LINE_HEIGHT
        : 0;
      const firstBulletH =
        bullets.length > 0 ? estimateBulletHeight(bullets[0]) : 0;
      ensureSpace(headerHeight + descHeight + firstBulletH);

      if (p.url) {
        renderLeftWithRightDate(p.name, p.url, "bold", 5, {
          fontSize: 9,
          r: 80,
          g: 80,
          b: 200,
        });
      } else {
        renderLeftWithRightDate(p.name, "", "bold", 5);
      }

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      if (p.description) {
        renderWrapped(p.description, MARGIN, CONTENT_WIDTH);
      }
      bullets.forEach((bullet) => renderBullet(bullet));
      y += ENTRY_GAP;
    });
  }

  // ── Certifications ──
  if (includeCertifications && resume.certifications && resume.certifications.length > 0) {
    drawSectionHeader("Certifications");

    resume.certifications.forEach((c) => {
      renderLeftWithRightDate(
        `${BULLET_CHAR} ${c.name} — ${c.issuer}`,
        c.year,
        "normal",
        LINE_HEIGHT + 1,
      );
    });
  }

  return doc;
}

export function generateResumePdf(
  resume: ProposedResume,
  profile: ResumePersonalInfo,
  options?: PdfSectionOptions,
) {
  const doc = buildPdfDoc(resume, profile, options);
  const stem = buildApplicationDownloadStem(
    profile.fullName,
    options?.fileNameContext,
  );
  doc.save(`${stem}_Resume.pdf`);
}

export function generateResumePdfBlob(
  resume: ProposedResume,
  profile: ResumePersonalInfo,
  options?: PdfSectionOptions,
): Blob {
  const doc = buildPdfDoc(resume, profile, options);
  return doc.output("blob");
}

// ─────────────────────────────────────────────
// Cover Letter PDF
// ─────────────────────────────────────────────

function buildCoverLetterDoc(coverLetter: string, fullName: string): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  renderCoverLetterPages(doc, coverLetter, fullName);
  return doc;
}

function renderCoverLetterPages(doc: jsPDF, coverLetter: string, fullName: string) {
  let y = MARGIN + 10;

  const paragraphs = coverLetter.split(/\n\s*\n/).filter((p) => p.trim());

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);

  for (const paragraph of paragraphs) {
    const lines = paragraph
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    for (const line of lines) {
      const isSignoff = line === "Sincerely," || line === fullName;

      if (isSignoff && line === "Sincerely,") {
        y += 8;
      }
      if (isSignoff) {
        doc.setFont("helvetica", line === fullName ? "bold" : "normal");
      }

      const wrapped = wrapText(doc, line, CONTENT_WIDTH);
      for (const wl of wrapped) {
        if (y + LINE_HEIGHT + 2 > BOTTOM_MARGIN) {
          doc.addPage();
          y = MARGIN;
        }
        doc.text(wl, MARGIN, y);
        y += LINE_HEIGHT + 1;
      }

      if (isSignoff) {
        doc.setFont("helvetica", "normal");
      }
    }

    y += 4;
  }
}

export function generateCoverLetterPdf(
  coverLetter: string,
  fullName: string,
  fileNameContext?: ApplicationFileNameContext,
) {
  const doc = buildCoverLetterDoc(coverLetter, fullName);
  const stem = buildApplicationDownloadStem(fullName, fileNameContext);
  doc.save(`${stem}_CoverLetter.pdf`);
}

export function generateCoverLetterPdfBlob(
  coverLetter: string,
  fullName: string,
): Blob {
  const doc = buildCoverLetterDoc(coverLetter, fullName);
  return doc.output("blob");
}

export function generateMergedPdf(
  resume: ProposedResume,
  profile: ResumePersonalInfo,
  coverLetter: string,
  resumeOptions?: PdfSectionOptions,
) {
  const doc = buildPdfDoc(resume, profile, resumeOptions);
  renderCoverLetterInto(doc, coverLetter, profile.fullName);
  const stem = buildApplicationDownloadStem(
    profile.fullName,
    resumeOptions?.fileNameContext,
  );
  doc.save(`${stem}_ResumeCover.pdf`);
}

function renderCoverLetterInto(doc: jsPDF, coverLetter: string, fullName: string) {
  doc.addPage();
  renderCoverLetterPages(doc, coverLetter, fullName);
}
