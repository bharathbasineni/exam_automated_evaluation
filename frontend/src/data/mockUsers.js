export const MOCK_USERS = [
  {
    id: "user-student",
    studentId: "24CS001",
    name: "Student",
    email: "student@evaluationengine.com",
    password: "password123",
    role: "STUDENT",
    identifier: "24CS001",
    department: "Computer Science"
  },
  {
    id: "user-student-2",
    studentId: "24CS002",
    name: "Priya Sharma",
    email: "priya.sharma@evaluationengine.com",
    password: "password123",
    role: "STUDENT",
    identifier: "24CS002",
    department: "Information Technology"
  },
  {
    id: "user-student-3",
    studentId: "24IT003",
    name: "Rahul Verma",
    email: "rahul.verma@evaluationengine.com",
    password: "password123",
    role: "STUDENT",
    identifier: "24IT003",
    department: "Software Engineering"
  },
  {
    id: "user-student-4",
    studentId: "24SE004",
    name: "Ananya Iyer",
    email: "ananya.iyer@evaluationengine.com",
    password: "password123",
    role: "STUDENT",
    identifier: "24SE004",
    department: "Computer Science"
  },
  {
    id: "user-admin",
    name: "Administrator",
    email: "admin@evaluationengine.com",
    password: "adminpassword",
    role: "ADMIN",
    identifier: "ADM-2024-001",
    department: "Examination Department"
  }
];

export const getStoredUsers = () => {
  const data = localStorage.getItem("evaluationengine_users") || localStorage.getItem("eduassess_users");
  if (!data) {
    localStorage.setItem("evaluationengine_users", JSON.stringify(MOCK_USERS));
    return MOCK_USERS;
  }
  try {
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) {
      localStorage.setItem("evaluationengine_users", JSON.stringify(MOCK_USERS));
      return MOCK_USERS;
    }

    // Filter out invalid/corrupted test accounts created during earlier dev testing (e.g. emails like "abc", "test")
    // Keep all demo mock users and users with valid emails and names
    const emailRegex = /^[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;
    const mockMap = new Map(MOCK_USERS.map((m) => [m.id, m]));
    const mockEmailSet = new Set(MOCK_USERS.map((m) => m.email.toLowerCase()));

    const cleanUsers = parsed.filter((u) => {
      if (!u || typeof u !== 'object') return false;
      // Always retain mock users
      if (mockMap.has(u.id) || mockEmailSet.has((u.email || '').toLowerCase())) return true;
      // Retain registered users only if they have valid email and valid name
      const isValidEmail = typeof u.email === 'string' && emailRegex.test(u.email.trim());
      const isValidName = typeof u.name === 'string' && u.name.trim().length >= 2;
      return isValidEmail && isValidName;
    });

    // Normalize users: ensure demo students have updated demo studentId and all have consistent fields
    const normalized = cleanUsers.map((u) => {
      const mockMatch = mockMap.get(u.id);
      if (mockMatch) {
        return {
          ...u,
          email: mockMatch.email,
          studentId: mockMatch.studentId || u.studentId || mockMatch.identifier,
          identifier: mockMatch.identifier || u.identifier
        };
      }
      return {
        ...u,
        studentId: u.studentId || u.identifier || 'Not provided',
        identifier: u.identifier || u.studentId || 'Not provided'
      };
    });

    const existingIds = new Set(normalized.map((u) => u.id));
    const missing = MOCK_USERS.filter((u) => !existingIds.has(u.id));
    const finalUsers = missing.length > 0 ? [...normalized, ...missing] : normalized;
    localStorage.setItem("evaluationengine_users", JSON.stringify(finalUsers));
    return finalUsers;
  } catch (e) {
    localStorage.setItem("evaluationengine_users", JSON.stringify(MOCK_USERS));
    return MOCK_USERS;
  }
};
