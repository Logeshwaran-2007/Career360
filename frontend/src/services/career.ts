import { jsPDF } from 'jspdf';
import { supabase } from '@/lib/supabase';
import type { ResumeData, ResumeTemplateKey } from '@/types/database';

export function createEmptyResumeData(defaults?: Partial<ResumeData>): ResumeData {
  return {
    fullName: defaults?.fullName || '',
    email: defaults?.email || '',
    phone: defaults?.phone || '',
    location: defaults?.location || '',
    headline: defaults?.headline || 'Software Engineering Candidate',
    summary: defaults?.summary || '',
    githubUrl: defaults?.githubUrl || '',
    linkedinUrl: defaults?.linkedinUrl || '',
    education: defaults?.education || [],
    technicalSkills: defaults?.technicalSkills || [],
    projects: defaults?.projects || [],
    internships: defaults?.internships || [],
    workExperience: defaults?.workExperience || [],
    certifications: defaults?.certifications || [],
    achievements: defaults?.achievements || [],
    languages: defaults?.languages || ['English'],
  };
}

export function computeResumeCompleteness(d: ResumeData): number {
  let score = 0;
  if (d.fullName.trim() && d.email.trim()) score += 15;
  if (d.phone.trim() || d.location.trim()) score += 5;
  if (d.summary.trim().length >= 30) score += 15;
  if (d.githubUrl.trim() || d.linkedinUrl.trim()) score += 10;
  if (d.education.length > 0) score += 15;
  if (d.technicalSkills.length >= 3) score += 15;
  if (d.projects.length > 0) score += 15;
  if (d.internships.length > 0 || d.workExperience.length > 0) score += 5;
  if (d.certifications.length > 0 || d.achievements.length > 0) score += 5;
  return Math.min(100, score);
}

export function exportResumeToPdf(data: ResumeData, templateKey: ResumeTemplateKey, fileName: string) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 44;

  const accentRgb: [number, number, number] =
    templateKey === 'executive-dark'
      ? [22, 163, 74]
      : templateKey === 'modern-split'
      ? [37, 99, 235]
      : templateKey === 'technical-grid'
      ? [220, 38, 38]
      : [16, 185, 129];

  const ensureSpace = (needed = 40) => {
    if (y + needed > 790) {
      doc.addPage();
      y = 44;
    }
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42);
  doc.text(data.fullName || 'Candidate Name', 42, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(...accentRgb);
  doc.text(data.headline || '', 42, y);
  y += 15;

  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const contactParts = [data.email, data.phone, data.location, data.githubUrl, data.linkedinUrl].filter(Boolean);
  const contactLines = doc.splitTextToSize(contactParts.join('  |  '), pageWidth - 84);
  doc.text(contactLines, 42, y);
  y += contactLines.length * 12 + 8;

  doc.setDrawColor(...accentRgb);
  doc.setLineWidth(1.2);
  doc.line(42, y, pageWidth - 42, y);
  y += 18;

  const addSectionTitle = (title: string) => {
    ensureSpace(36);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...accentRgb);
    doc.text(title.toUpperCase(), 42, y);
    y += 14;
  };

  const addBodyText = (text: string, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(text, pageWidth - 84);
    ensureSpace(lines.length * 12 + 6);
    doc.text(lines, 42, y);
    y += lines.length * 12 + 4;
  };

  if (data.summary.trim()) {
    addSectionTitle('Professional Summary');
    addBodyText(data.summary);
    y += 6;
  }

  if (data.technicalSkills.length > 0) {
    addSectionTitle('Technical Skills');
    addBodyText(data.technicalSkills.join(' • '));
    y += 6;
  }

  if (data.education.length > 0) {
    addSectionTitle('Education');
    data.education.forEach((ed) => {
      addBodyText(`${ed.degree} — ${ed.institution} (${ed.period}) ${ed.grade ? `| ${ed.grade}` : ''}`, true);
    });
    y += 6;
  }

  if (data.projects.length > 0) {
    addSectionTitle('Projects');
    data.projects.forEach((p) => {
      addBodyText(`${p.title}${p.tech ? ` [${p.tech}]` : ''}`, true);
      if (p.description) addBodyText(p.description);
    });
    y += 6;
  }

  if (data.internships.length > 0 || data.workExperience.length > 0) {
    addSectionTitle('Experience & Internships');
    [...data.workExperience, ...data.internships].forEach((exp) => {
      addBodyText(`${exp.role} — ${exp.company} (${exp.period})`, true);
      if (exp.summary) addBodyText(exp.summary);
    });
    y += 6;
  }

  if (data.certifications.length > 0) {
    addSectionTitle('Certifications');
    data.certifications.forEach((c) => {
      addBodyText(`${c.name} — ${c.issuer} (${c.year})`);
    });
    y += 6;
  }

  if (data.achievements.length > 0) {
    addSectionTitle('Achievements');
    data.achievements.forEach((a) => addBodyText(`• ${a}`));
    y += 6;
  }

  if (data.languages.length > 0) {
    addSectionTitle('Languages');
    addBodyText(data.languages.join(', '));
  }

  doc.save(`${fileName.replace(/[^a-zA-Z0-9_-]/g, '_') || 'resume'}.pdf`);
}

export async function requestResumeAiSuggestions(resume: ResumeData) {
  const { data, error } = await supabase.functions.invoke<{
    configured: boolean;
    reason?: string;
    suggestions: string[];
  }>('resume-ai-suggest', {
    body: { resume },
  });

  if (error) {
    return {
      configured: false,
      reason: `AI suggestion service unavailable (${error.message}).`,
      suggestions: [],
    };
  }
  return data || { configured: false, reason: 'AI service not configured.', suggestions: [] };
}

export interface PlacementReadinessBreakdown {
  overallScore: number;
  resumeScore: number;
  codingScore: number;
  aptitudeScore: number;
  skillScore: number;
  academicCareerScore: number;
}

export async function computeLivePlacementReadiness(userId: string): Promise<PlacementReadinessBreakdown> {
  const [resumesRes, lbRes, puzzleRes, spRes, skillsReqRes, appsRes, attRes] = await Promise.all([
    supabase.from('resumes').select('completeness_score').eq('user_id', userId),
    supabase.from('leaderboards').select('problems_solved, puzzles_solved').eq('user_id', userId).maybeSingle(),
    supabase.from('puzzle_attempts').select('is_correct').eq('user_id', userId),
    supabase.from('student_profiles').select('cgpa, technical_skills').eq('user_id', userId).maybeSingle(),
    supabase.from('skill_requirements').select('skills(name)'),
    supabase.from('job_applications').select('status').eq('student_id', userId),
    supabase.from('attendance').select('status').eq('student_id', userId),
  ]);

  const resumeScores = (resumesRes.data || []).map((r) => r.completeness_score || 0);
  const bestResume = resumeScores.length > 0 ? Math.max(...resumeScores) : 0;

  const problemsSolved = lbRes.data?.problems_solved ?? 0;
  const codingScore = Math.min(100, Math.round((problemsSolved / 20) * 100));

  const pAttempts = puzzleRes.data || [];
  const pCorrect = pAttempts.filter((p) => p.is_correct).length;
  const aptitudeScore =
    pAttempts.length > 0
      ? Math.round((pCorrect / pAttempts.length) * 70 + Math.min(30, pCorrect * 3))
      : 0;

  const userSkills = new Set(
    (spRes.data?.technical_skills || []).map((s: string) => s.toLowerCase().trim())
  );
  const marketSkills = Array.from(
    new Set(
      (skillsReqRes.data || [])
        .map((r) => (r.skills as unknown as { name?: string } | null)?.name?.toLowerCase().trim())
        .filter((x): x is string => Boolean(x))
    )
  );
  const matchedCount = marketSkills.filter((s) => userSkills.has(s)).length;
  const skillScore =
    marketSkills.length > 0 ? Math.min(100, Math.round((matchedCount / Math.min(8, marketSkills.length)) * 100)) : 0;

  const cgpa = Number(spRes.data?.cgpa ?? 0);
  const cgpaPart = Math.min(50, Math.round((cgpa / 10) * 50));
  const attRows = attRes.data || [];
  const attPresent = attRows.filter((a) => a.status === 'present' || a.status === 'late').length;
  const attPart = attRows.length > 0 ? Math.round((attPresent / attRows.length) * 30) : 0;
  const appsPart = Math.min(20, (appsRes.data?.length || 0) * 5);
  const academicCareerScore = Math.min(100, cgpaPart + attPart + appsPart);

  const overallScore = Math.round(
    bestResume * 0.25 +
      codingScore * 0.25 +
      aptitudeScore * 0.15 +
      skillScore * 0.2 +
      academicCareerScore * 0.15
  );

  return {
    overallScore,
    resumeScore: bestResume,
    codingScore,
    aptitudeScore,
    skillScore,
    academicCareerScore,
  };
}
