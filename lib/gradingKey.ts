/** Identifies a lot within a card: "" for raw copies, "COMPANY:GRADE" for graded ones. */
export function buildGradingKey(gradingCompany: string | null, gradingGrade: string | null): string {
  const company = gradingCompany?.trim().toUpperCase();
  const grade = gradingGrade?.trim().toUpperCase();
  return company && grade ? `${company}:${grade}` : "";
}
