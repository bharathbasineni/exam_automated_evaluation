export const MOCK_EXAMS = [
  {
    id: "exam-01",
    code: "CS101",
    title: "Java Programming",
    subject: "Computer Science",
    description: "Assessment on core Java, object-oriented concepts, exception handling, and collections framework.",
    durationMinutes: 30,
    totalMarks: 30,
    passingMarks: 15,
    totalQuestions: 10,
    status: "PUBLISHED",
    instructions: [
      "Total 10 multiple-choice questions.",
      "Time allocated is 30 minutes.",
      "Each question carries 3 marks.",
      "The exam will automatically submit when the timer expires.",
      "Review your answers before submitting."
    ]
  },
  {
    id: "exam-02",
    code: "CS201",
    title: "Database Management Systems",
    subject: "Computer Science",
    description: "Evaluation of relational database concepts, SQL queries, normalization, and transaction processing.",
    durationMinutes: 30,
    totalMarks: 30,
    passingMarks: 15,
    totalQuestions: 10,
    status: "PUBLISHED",
    instructions: [
      "Total 10 multiple-choice questions.",
      "Time allocated is 30 minutes.",
      "Each question carries 3 marks.",
      "Review your answers before submitting."
    ]
  },
  {
    id: "exam-03",
    code: "CS301",
    title: "Computer Networks",
    subject: "Computer Science",
    description: "Assessment on network models, OSI layers, TCP/IP protocols, and routing algorithms.",
    durationMinutes: 30,
    totalMarks: 30,
    passingMarks: 15,
    totalQuestions: 10,
    status: "PUBLISHED",
    instructions: [
      "Total 10 multiple-choice questions.",
      "Time allocated is 30 minutes.",
      "Each question carries 3 marks.",
      "Review your answers before submitting."
    ]
  },
  {
    id: "exam-04",
    code: "CS401",
    title: "Operating Systems",
    subject: "Computer Science",
    description: "Covers process management, CPU scheduling, memory management, and file systems.",
    durationMinutes: 30,
    totalMarks: 30,
    passingMarks: 15,
    totalQuestions: 10,
    status: "PUBLISHED",
    instructions: [
      "Total 10 multiple-choice questions.",
      "Time allocated is 30 minutes.",
      "Each question carries 3 marks.",
      "Review your answers before submitting."
    ]
  },
  {
    id: "exam-05",
    code: "CS501",
    title: "Software Engineering",
    subject: "Computer Science",
    description: "Covers software development life cycle, agile principles, testing, and design patterns.",
    durationMinutes: 30,
    totalMarks: 30,
    passingMarks: 15,
    totalQuestions: 10,
    status: "DRAFT",
    instructions: [
      "Total 10 multiple-choice questions.",
      "Time allocated is 30 minutes.",
      "Each question carries 3 marks."
    ]
  }
];

export const getStoredExams = () => {
  const data = localStorage.getItem("evaluationengine_exams") || localStorage.getItem("eduassess_exams");
  if (!data) {
    localStorage.setItem("evaluationengine_exams", JSON.stringify(MOCK_EXAMS));
    return MOCK_EXAMS;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    return MOCK_EXAMS;
  }
};

export const saveStoredExams = (exams) => {
  localStorage.setItem("evaluationengine_exams", JSON.stringify(exams));
};
