import { Document, Font, Page, StyleSheet, Text } from "@react-pdf/renderer";
import { z } from "zod";

Font.registerHyphenationCallback((word) => [word]);

export const coverLetterPdfRequestSchema = z.object({
  kind: z.literal("cover-letter"),
  letter: z
    .string()
    .trim()
    .min(1, "Cover letter text is empty.")
    .max(8_000, "Cover letters must be 8,000 characters or fewer."),
  filename: z.string().trim().max(120).optional(),
});

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 11,
    color: "#111111",
    paddingTop: 72,
    paddingBottom: 72,
    paddingHorizontal: 72,
  },
  paragraph: {
    fontFamily: "Helvetica",
    fontSize: 11,
    lineHeight: 1.45,
    marginBottom: 12,
  },
});

function paragraphs(letter: string): string[] {
  const blocks = letter
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  return blocks.length > 0 ? blocks : [letter.trim()];
}

export function CoverLetterPdfDocument({ letter }: { letter: string }) {
  return (
    <Document title="Cover letter" subject="Cover letter">
      <Page size="LETTER" style={styles.page}>
        {paragraphs(letter).map((paragraph, index) => (
          <Text key={`paragraph-${index}`} style={styles.paragraph}>
            {paragraph}
          </Text>
        ))}
      </Page>
    </Document>
  );
}
