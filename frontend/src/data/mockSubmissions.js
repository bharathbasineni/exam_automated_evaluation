export const MOCK_SUBMISSIONS = [
  {
    id: "sub-1001",
    examId: "exam-01",
    examTitle: "Java Programming",
    studentId: "user-student",
    studentName: "Student",
    studentRoll: "24CS001",
    submittedAt: "2026-09-15T10:00:00Z",
    status: "EVALUATED",
    score: 27,
    totalMarks: 30,
    percentage: 90.0,
    resultId: "res-001"
  },
  {
    id: "sub-1002",
    examId: "exam-02",
    examTitle: "Database Management Systems",
    studentId: "user-student",
    studentName: "Student",
    studentRoll: "24CS001",
    submittedAt: "2026-09-12T14:30:00Z",
    status: "EVALUATED",
    score: 24,
    totalMarks: 30,
    percentage: 80.0,
    resultId: "res-002"
  }
];

export const getStoredSubmissions = () => {
  const data = localStorage.getItem("evaluationengine_submissions") || localStorage.getItem("eduassess_submissions");
  if (!data) {
    localStorage.setItem("evaluationengine_submissions", JSON.stringify(MOCK_SUBMISSIONS));
    return MOCK_SUBMISSIONS;
  }
  try {
    const parsed = JSON.parse(data);
    if (Array.isArray(parsed)) {
      return parsed.map((s) => s.studentRoll === 'STU-2024-001' ? { ...s, studentRoll: '24CS001' } : s);
    }
    return MOCK_SUBMISSIONS;
  } catch (e) {
    return MOCK_SUBMISSIONS;
  }
};

export const saveStoredSubmissions = (subs) => {
  localStorage.setItem("evaluationengine_submissions", JSON.stringify(subs));
};
