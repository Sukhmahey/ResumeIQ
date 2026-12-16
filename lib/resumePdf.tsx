import {
  Document,
  Font,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import type { ReactNode } from "react";
import { z } from "zod";

Font.registerHyphenationCallback((word) => [word]);

const optionalText = z.string().max(4_000).optional().nullable();

export const resumePdfProfileSchema = z.object({
  fullName: optionalText,
  email: optionalText,
  phone: optionalText,
  city: optionalText,
  province: optionalText,
  country: optionalText,
  linkedin: optionalText,
  github: optionalText,
  portfolio: optionalText,
  summary: optionalText,
  headline: z.string().max(300).optional(),
  skills: z.array(z.string().max(120)).max(80).optional().default([]),
  workExperience: z
    .array(
      z.object({
        id: z.string().max(160).optional().nullable(),
        company: optionalText,
        role: optionalText,
        city: optionalText,
        country: optionalText,
        startDate: optionalText,
        endDate: optionalText,
        current: z.boolean().optional().nullable(),
        bullets: z.array(z.string().max(800)).max(20).optional().nullable(),
      }),
    )
    .max(30)
    .optional()
    .default([]),
  education: z
    .array(
      z.object({
        institution: optionalText,
        degree: optionalText,
        field: optionalText,
        graduationYear: optionalText,
        gpa: optionalText,
        city: optionalText,
        country: optionalText,
      }),
    )
    .max(20)
    .optional()
    .default([]),
  projects: z
    .array(
      z.object({
        name: optionalText,
        description: optionalText,
        bullets: z.array(z.string().max(800)).max(20).optional().nullable(),
        techStack: z.array(z.string().max(120)).max(40).optional().nullable(),
        url: optionalText,
      }),
    )
    .max(20)
    .optional()
    .default([]),
  certifications: z
    .array(
      z.object({
        name: optionalText,
        issuer: optionalText,
        year: optionalText,
      }),
    )
    .max(20)
    .optional()
    .default([]),
});

export type ResumePdfProfile = z.infer<typeof resumePdfProfileSchema>;

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#111111",
    paddingTop: 46,
    paddingBottom: 46,
    paddingHorizontal: 54,
  },
  name: {
    fontFamily: "Helvetica-Bold",
    fontSize: 20,
    lineHeight: 1.15,
  },
  headline: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    marginTop: 3,
    lineHeight: 1.2,
  },
  contact: {
    fontSize: 9,
    lineHeight: 1.35,
    marginTop: 4,
    color: "#222222",
  },
  rule: {
    marginTop: 8,
    marginBottom: 12,
    borderBottomWidth: 0.75,
    borderBottomColor: "#111111",
  },
  section: {
    marginBottom: 12,
  },
  heading: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    marginBottom: 4,
    lineHeight: 1.2,
  },
  body: {
    fontSize: 10,
    lineHeight: 1.4,
  },
  skills: {
    fontSize: 10,
    lineHeight: 1.4,
  },
  role: {
    marginBottom: 9,
  },
  roleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  titleColumn: {
    width: "74%",
    paddingRight: 12,
  },
  roleTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    lineHeight: 1.3,
  },
  dates: {
    fontSize: 10,
    lineHeight: 1.3,
    width: "26%",
    textAlign: "right",
  },
  location: {
    fontSize: 9.5,
    lineHeight: 1.3,
    marginTop: 1,
    color: "#222222",
  },
  bullet: {
    fontSize: 10,
    lineHeight: 1.35,
    marginTop: 2,
    paddingLeft: 10,
  },
  entry: {
    marginBottom: 6,
  },
  plain: {
    fontSize: 10,
    lineHeight: 1.35,
    marginTop: 1,
  },
});

function clean(value?: string | null): string {
  return value?.replace(/\s+/g, " ").trim() ?? "";
}

function cleanList(values?: readonly (string | null)[] | null): string[] {
  if (!values) return [];
  return values.map((value) => clean(value)).filter(Boolean);
}

function joinParts(parts: Array<string | null | undefined>, separator: string): string {
  return parts.map((part) => clean(part)).filter(Boolean).join(separator);
}

function formatMonth(value?: string | null): string {
  const trimmed = clean(value);
  const match = /^(\d{4})-(\d{2})$/.exec(trimmed);
  if (!match) return trimmed;
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) return trimmed;
  return `${MONTHS[monthIndex]} ${match[1]}`;
}

function dateRange(
  start?: string | null,
  end?: string | null,
  current?: boolean | null,
): string {
  const startText = formatMonth(start);
  const endText = current ? "Present" : formatMonth(end);
  if (startText && endText) return `${startText} – ${endText}`;
  return startText || endText;
}

function sortRoles<T extends { startDate?: string | null; current?: boolean | null }>(
  items: readonly T[],
): T[] {
  return [...items].sort((left, right) => {
    if (Boolean(left.current) !== Boolean(right.current)) {
      return left.current ? -1 : 1;
    }
    const startA = clean(left.startDate);
    const startB = clean(right.startDate);
    if (!startA) return startB ? 1 : 0;
    if (!startB) return -1;
    return startB.localeCompare(startA);
  });
}

export function resumePdfFilename(fullName?: string | null): string {
  const ascii = clean(fullName)
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/[\\/:*?"<>|]+/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `${ascii || "Resume"}-Resume.pdf`;
}

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>{title}</Text>
      {children}
    </View>
  );
}

function Bullet({ children }: { children: string }) {
  return <Text style={styles.bullet}>• {children}</Text>;
}

export function ResumePdfDocument({ profile }: { profile: ResumePdfProfile }) {
  const roles = sortRoles(profile.workExperience).filter((job) => {
    const bullets = cleanList(job.bullets);
    return Boolean(
      clean(job.role) ||
        clean(job.company) ||
        dateRange(job.startDate, job.endDate, job.current) ||
        bullets.length,
    );
  });
  const derivedHeadline =
    clean(roles.find((job) => job.current)?.role) || clean(roles[0]?.role);
  const headline =
    profile.headline !== undefined ? clean(profile.headline) : derivedHeadline;
  const name = clean(profile.fullName) || "Resume";
  const contact = joinParts(
    [
      profile.email,
      profile.phone,
      joinParts([profile.city, profile.province, profile.country], ", "),
      profile.linkedin,
      profile.github,
      profile.portfolio,
    ],
    "  |  ",
  );
  const summary = clean(profile.summary);
  const skills = cleanList(profile.skills);
  const education = profile.education.filter((item) =>
    Boolean(
      clean(item.degree) ||
        clean(item.field) ||
        clean(item.institution) ||
        clean(item.graduationYear),
    ),
  );
  const projects = profile.projects.filter((item) => {
    const bullets = cleanList(item.bullets);
    return Boolean(
      clean(item.name) ||
        clean(item.description) ||
        clean(item.url) ||
        bullets.length ||
        cleanList(item.techStack).length,
    );
  });
  const certifications = profile.certifications.filter((item) =>
    Boolean(clean(item.name) || clean(item.issuer) || clean(item.year)),
  );

  return (
    <Document
      title={`${name} resume`}
      author={name}
      subject="Resume"
    >
      <Page size="LETTER" style={styles.page}>
        <Text style={styles.name}>{name}</Text>
        {headline ? <Text style={styles.headline}>{headline}</Text> : null}
        {contact ? <Text style={styles.contact}>{contact}</Text> : null}
        <View style={styles.rule} />

        {summary ? (
          <Section title="Summary">
            <Text style={styles.body}>{summary}</Text>
          </Section>
        ) : null}

        {skills.length ? (
          <Section title="Skills">
            <Text style={styles.skills}>{skills.join(", ")}</Text>
          </Section>
        ) : null}

        {roles.length ? (
          <Section title="Experience">
            {roles.map((job, index) => {
              const title = joinParts([job.role, job.company], ", ");
              const dates = dateRange(job.startDate, job.endDate, job.current);
              const location = joinParts([job.city, job.country], ", ");
              const bullets = cleanList(job.bullets);
              return (
                <View key={job.id || `role-${index}`} style={styles.role} wrap={false}>
                  <View style={styles.roleRow}>
                    <View style={styles.titleColumn}>
                      <Text style={styles.roleTitle}>{title || "Experience"}</Text>
                    </View>
                    {dates ? <Text style={styles.dates}>{dates}</Text> : null}
                  </View>
                  {location ? <Text style={styles.location}>{location}</Text> : null}
                  {bullets.map((bullet, bulletIndex) => (
                    <Bullet key={`${job.id || index}-bullet-${bulletIndex}`}>
                      {bullet}
                    </Bullet>
                  ))}
                </View>
              );
            })}
          </Section>
        ) : null}

        {education.length ? (
          <Section title="Education">
            {education.map((item, index) => {
              const credential = joinParts([item.degree, item.field], ", ");
              const place = joinParts(
                [item.institution, joinParts([item.city, item.country], ", ")],
                ", ",
              );
              const year = clean(item.graduationYear);
              const gpa = clean(item.gpa);
              return (
                <View key={`edu-${index}`} style={styles.entry} wrap={false}>
                  <View style={styles.roleRow}>
                    <View style={styles.titleColumn}>
                      <Text style={styles.roleTitle}>
                        {credential || place || "Education"}
                      </Text>
                      {credential && place ? (
                        <Text style={styles.location}>{place}</Text>
                      ) : null}
                      {gpa ? (
                        <Text style={styles.location}>{`GPA ${gpa}`}</Text>
                      ) : null}
                    </View>
                    {year ? <Text style={styles.dates}>{year}</Text> : null}
                  </View>
                </View>
              );
            })}
          </Section>
        ) : null}

        {projects.length ? (
          <Section title="Projects">
            {projects.map((project, index) => {
              const tech = cleanList(project.techStack);
              const bullets = cleanList(project.bullets);
              const description = clean(project.description);
              const url = clean(project.url);
              return (
                <View key={`project-${index}`} style={styles.entry}>
                  {clean(project.name) ? (
                    <Text style={styles.roleTitle}>{clean(project.name)}</Text>
                  ) : null}
                  {description ? <Text style={styles.plain}>{description}</Text> : null}
                  {url ? <Text style={styles.plain}>{url}</Text> : null}
                  {tech.length ? (
                    <Text style={styles.plain}>{tech.join(", ")}</Text>
                  ) : null}
                  {bullets.map((bullet, bulletIndex) => (
                    <Bullet key={`project-${index}-bullet-${bulletIndex}`}>
                      {bullet}
                    </Bullet>
                  ))}
                </View>
              );
            })}
          </Section>
        ) : null}

        {certifications.length ? (
          <Section title="Certifications">
            {certifications.map((item, index) => {
              const label = joinParts([item.name, item.issuer], " — ");
              const year = clean(item.year);
              return (
                <View key={`cert-${index}`} style={styles.entry} wrap={false}>
                  <View style={styles.roleRow}>
                    <View style={styles.titleColumn}>
                      <Text style={styles.roleTitle}>{label || "Certification"}</Text>
                    </View>
                    {year ? <Text style={styles.dates}>{year}</Text> : null}
                  </View>
                </View>
              );
            })}
          </Section>
        ) : null}
      </Page>
    </Document>
  );
}
