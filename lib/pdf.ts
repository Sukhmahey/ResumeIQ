import jsPDF from "jspdf";
import { ProposedResume } from "@/types/analysis";
import { UserProfile } from "@/types/profile";
import { formatDateRange } from "./format";

const MARGIN = 19.05; // 0.75in
const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const BOTTOM_MARGIN = PAGE_HEIGHT - MARGIN;
const LINE_HEIGHT = 4.5;

function addPageIfNeeded(doc: jsPDF, y: number, needed: number): number {
  if (y + needed > BOTTOM_MARGIN) {
    doc.addPage();
    return MARGIN;
  }
  return y;
}

function wrapText(doc: jsPDF, text: string, maxWidth: number): string[] {
  return doc.splitTextToSize(text, maxWidth);
}

function buildPdfDoc(resume: ProposedResume, profile: UserProfile): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  let y = MARGIN;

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
      y += 4.5;
    });
  }
  y += 3;

  function drawSectionHeader(title: string) {
    y = addPageIfNeeded(doc, y, 14);
    doc.setDrawColor(0);
    doc.setLineWidth(0.3);
    doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);
    y += 5;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(title.toUpperCase(), MARGIN, y);
    y += 6;
  }

  if (resume.summary) {
    drawSectionHeader("Professional Summary");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const lines = wrapText(doc, resume.summary, CONTENT_WIDTH);
    lines.forEach((line) => {
      y = addPageIfNeeded(doc, y, LINE_HEIGHT);
      doc.text(line, MARGIN, y);
      y += LINE_HEIGHT;
    });
    y += 3;
  }

  if (resume.workExperience.length > 0) {
    drawSectionHeader("Work Experience");

    resume.workExperience.forEach((w) => {
      y = addPageIfNeeded(doc, y, 16);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(w.role, MARGIN, y);

      const dateStr = formatDateRange(w.startDate, w.endDate, w.current);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(dateStr, PAGE_WIDTH - MARGIN, y, { align: "right" });
      y += 5;

      doc.setFont("helvetica", "italic");
      doc.setFontSize(10);
      doc.text(w.company, MARGIN, y);
      y += 5;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      w.bullets.forEach((bullet) => {
        const bulletText = `\u2022 ${bullet}`;
        const lines = wrapText(doc, bulletText, CONTENT_WIDTH - 4);
        lines.forEach((line, li) => {
          y = addPageIfNeeded(doc, y, LINE_HEIGHT);
          doc.text(line, MARGIN + (li === 0 ? 0 : 4), y);
          y += LINE_HEIGHT;
        });
      });
      y += 3;
    });
  }

  if (resume.skills.length > 0) {
    drawSectionHeader("Skills");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const skillsText = resume.skills.join(", ");
    const lines = wrapText(doc, skillsText, CONTENT_WIDTH);
    lines.forEach((line) => {
      y = addPageIfNeeded(doc, y, LINE_HEIGHT);
      doc.text(line, MARGIN, y);
      y += LINE_HEIGHT;
    });
    y += 3;
  }

  if (resume.education.length > 0) {
    drawSectionHeader("Education");

    resume.education.forEach((e) => {
      y = addPageIfNeeded(doc, y, 12);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(`${e.degree} in ${e.field}`, MARGIN, y);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(e.graduationYear, PAGE_WIDTH - MARGIN, y, { align: "right" });
      y += 5;

      doc.setFont("helvetica", "italic");
      doc.setFontSize(10);
      doc.text(e.institution, MARGIN, y);
      y += 6;
    });
  }

  if (resume.projects.length > 0) {
    drawSectionHeader("Projects");

    resume.projects.forEach((p) => {
      y = addPageIfNeeded(doc, y, 14);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(p.name, MARGIN, y);

      if (p.techStack.length > 0) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        const techLabel = ` [${p.techStack.join(", ")}]`;
        doc.text(techLabel, MARGIN + doc.getTextWidth(p.name), y);
      }
      y += 5;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const descLines = wrapText(doc, p.description, CONTENT_WIDTH);
      descLines.forEach((line) => {
        y = addPageIfNeeded(doc, y, LINE_HEIGHT);
        doc.text(line, MARGIN, y);
        y += LINE_HEIGHT;
      });
      y += 3;
    });
  }

  if (resume.certifications && resume.certifications.length > 0) {
    drawSectionHeader("Certifications");

    resume.certifications.forEach((c) => {
      y = addPageIfNeeded(doc, y, 8);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(`\u2022 ${c.name} — ${c.issuer}`, MARGIN, y);
      doc.text(c.year, PAGE_WIDTH - MARGIN, y, { align: "right" });
      y += LINE_HEIGHT + 1;
    });
  }

  return doc;
}

export function generateResumePdf(
  resume: ProposedResume,
  profile: UserProfile,
) {
  const doc = buildPdfDoc(resume, profile);
  const fileName = `${profile.fullName.replace(/\s+/g, "_")}_Resume.pdf`;
  doc.save(fileName);
}

export function generateResumePdfBlob(
  resume: ProposedResume,
  profile: UserProfile,
): Blob {
  const doc = buildPdfDoc(resume, profile);
  return doc.output("blob");
}
