export const MOCK_RESULTS = [
  {
    id: "res-001",
    submissionId: "sub-1001",
    examId: "exam-01",
    examTitle: "Java Programming",
    studentId: "user-student",
    studentName: "Student",
    studentRoll: "24CS001",
    totalQuestions: 10,
    answeredCount: 10,
    correctCount: 9,
    incorrectCount: 1,
    unansweredCount: 0,
    scoreObtained: 27,
    maxScore: 30,
    percentage: 90.0,
    status: "PASSED",
    completedAt: "2026-09-15T10:00:00Z",
    timeSpentSeconds: 980,
    userAnswers: {
      "q-java-001": "C",
      "q-java-002": "B",
      "q-java-003": "B",
      "q-java-004": "B",
      "q-java-005": "B",
      "q-java-006": "A",
      "q-java-007": "B",
      "q-java-008": "B",
      "q-java-009": "A",
      "q-java-010": "A"
    }
  },
  {
    id: "res-002",
    submissionId: "sub-1002",
    examId: "exam-02",
    examTitle: "Database Management Systems",
    studentId: "user-student",
    studentName: "Student",
    studentRoll: "24CS001",
    totalQuestions: 10,
    answeredCount: 9,
    correctCount: 8,
    incorrectCount: 1,
    unansweredCount: 1,
    scoreObtained: 24,
    maxScore: 30,
    percentage: 80.0,
    status: "PASSED",
    completedAt: "2026-09-12T14:30:00Z",
    timeSpentSeconds: 1140,
    userAnswers: {}
  }
];

export const getStoredResults = () => {
  const data = localStorage.getItem("evaluationengine_results") || localStorage.getItem("eduassess_results");
  if (!data) {
    localStorage.setItem("evaluationengine_results", JSON.stringify(MOCK_RESULTS));
    return MOCK_RESULTS;
  }
  try {
    const parsed = JSON.parse(data);
    if (Array.isArray(parsed)) {
      return parsed.map((r) => r.studentRoll === 'STU-2024-001' ? { ...r, studentRoll: '24CS001' } : r);
    }
    return MOCK_RESULTS;
  } catch (e) {
    return MOCK_RESULTS;
  }
};

export const saveStoredResults = (results) => {
  localStorage.setItem("evaluationengine_results", JSON.stringify(results));
};
