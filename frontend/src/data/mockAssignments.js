/**
 * ==============================================================================
 * Mock Exam Assignments
 * ==============================================================================
 * Entity Schema:
 * - id: string
 * - exam_id: string
 * - student_id: string
 * - assigned_by: string
 * - assigned_at: string (ISO timestamp)
 * - status: "ASSIGNED" | "IN_PROGRESS" | "COMPLETED"
 * ==============================================================================
 */

export const MOCK_ASSIGNMENTS = [
  {
    id: "asgn-001",
    exam_id: "exam-01",
    student_id: "user-student",
    assigned_by: "user-admin",
    assigned_at: "2026-09-10T09:00:00Z",
    status: "COMPLETED" // Evaluated in sub-1001 / res-001
  },
  {
    id: "asgn-002",
    exam_id: "exam-02",
    student_id: "user-student",
    assigned_by: "user-admin",
    assigned_at: "2026-09-10T09:00:00Z",
    status: "COMPLETED" // Evaluated in sub-1002 / res-002
  },
  {
    id: "asgn-003",
    exam_id: "exam-03",
    student_id: "user-student",
    assigned_by: "user-admin",
    assigned_at: "2026-09-14T10:00:00Z",
    status: "ASSIGNED" // Active / Available for candidate attempt
  },
  {
    id: "asgn-004",
    exam_id: "exam-04",
    student_id: "user-student",
    assigned_by: "user-admin",
    assigned_at: "2026-09-14T10:00:00Z",
    status: "ASSIGNED" // Active / Available for candidate attempt
  }
];

export const getStoredAssignments = () => {
  const data = localStorage.getItem("evaluationengine_assignments") || localStorage.getItem("eduassess_assignments");
  if (!data) {
    localStorage.setItem("evaluationengine_assignments", JSON.stringify(MOCK_ASSIGNMENTS));
    return MOCK_ASSIGNMENTS;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    return MOCK_ASSIGNMENTS;
  }
};

export const saveStoredAssignments = (assignments) => {
  localStorage.setItem("evaluationengine_assignments", JSON.stringify(assignments));
};
