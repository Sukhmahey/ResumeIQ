import jsPDF from "jspdf";
import { ProposedResume } from "@/types/analysis";
import { ResumePersonalInfo } from "@/types/profile";
import { formatDateRange } from "./format";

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
}

function buildPdfDoc(
  resume: ProposedResume,
  profile: ResumePersonalInfo,
  options: PdfSectionOptions = {},
): jsPDF {
  const { includeSkills = true, includeProjects = true, includeCertifications = true } = options;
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
  if (profile.github) contactParts.push(profile.github);
  if (profile.portfolio) contactParts.push(profile.portfolio);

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
  if (resume.workExperience.length > 0) {
    drawSectionHeader("Work Experience");

    resume.workExperience.forEach((w) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const headerHeight = 10;
      const firstBulletH =
        w.bullets.length > 0 ? estimateBulletHeight(w.bullets[0]) : 0;
      ensureSpace(headerHeight + firstBulletH);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);

      const dateStr = formatDateRange(w.startDate, w.endDate, w.current);
      const dateWidth = doc.getTextWidth(dateStr) + 2;
      const roleLines = wrapText(doc, w.role, CONTENT_WIDTH - dateWidth);
      doc.text(roleLines[0], MARGIN, y);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(dateStr, PAGE_WIDTH - MARGIN, y, { align: "right" });
      y += 5;

      if (roleLines.length > 1) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        for (let i = 1; i < roleLines.length; i++) {
          ensureSpace(5);
          doc.text(roleLines[i], MARGIN, y);
          y += 5;
        }
      }

      doc.setFont("helvetica", "italic");
      doc.setFontSize(10);
      const wLocation = [w.city, w.country].filter(Boolean).join(", ");
      const companyLine = wLocation
        ? `${w.company}, ${wLocation}`
        : w.company;
      doc.text(companyLine, MARGIN, y);
      y += 5;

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
      const entryHeight = 10 + (e.gpa?.trim() ? 5 : 0);
      ensureSpace(entryHeight);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(`${e.degree} in ${e.field}`, MARGIN, y);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const eduDateStr =
        e.startDate || e.endDate
          ? formatDateRange(e.startDate ?? "", e.endDate, false)
          : e.graduationYear;
      doc.text(eduDateStr, PAGE_WIDTH - MARGIN, y, { align: "right" });
      y += 5;

      doc.setFont("helvetica", "italic");
      doc.setFontSize(10);
      const eduLocation = [e.city, e.country].filter(Boolean).join(", ");
      const institutionLine = eduLocation
        ? `${e.institution}, ${eduLocation}`
        : e.institution;
      doc.text(institutionLine, MARGIN, y);
      y += 5;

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
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const bullets = p.bullets ?? [];
      const headerHeight = 5;
      const descHeight = p.description
        ? wrapText(doc, p.description, CONTENT_WIDTH).length * LINE_HEIGHT
        : 0;
      const firstBulletH =
        bullets.length > 0 ? estimateBulletHeight(bullets[0]) : 0;
      ensureSpace(headerHeight + descHeight + firstBulletH);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(p.name, MARGIN, y);

      if (p.url) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(80, 80, 200);
        doc.text(p.url, PAGE_WIDTH - MARGIN, y, { align: "right" });
        doc.setTextColor(0, 0, 0);
      }
      y += 5;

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
      ensureSpace(LINE_HEIGHT + 1);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(`${BULLET_CHAR} ${c.name} — ${c.issuer}`, MARGIN, y);
      doc.text(c.year, PAGE_WIDTH - MARGIN, y, { align: "right" });
      y += LINE_HEIGHT + 1;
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
  const fileName = `${profile.fullName.replace(/\s+/g, "_")}_Resume.pdf`;
  doc.save(fileName);
}

export function generateResumePdfBlob(
  resume: ProposedResume,
  profile: ResumePersonalInfo,
  options?: PdfSectionOptions,
): Blob {
  const doc = buildPdfDoc(resume, profile, options);
  return doc.output("blob");
}
