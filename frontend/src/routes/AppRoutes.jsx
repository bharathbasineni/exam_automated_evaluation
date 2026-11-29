import React from 'react';
import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { useAuth } from '../context/AuthContext';

// Public Pages
import { LandingPage } from '../pages/LandingPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';

// Student Pages
import { StudentDashboard } from '../pages/student/StudentDashboard';
import { AvailableExams } from '../pages/student/AvailableExams';
import { ExamInstructions } from '../pages/student/ExamInstructions';
import { ExamPage } from '../pages/student/ExamPage';
import { ResultPage } from '../pages/student/ResultPage';
import { PreviousResults } from '../pages/student/PreviousResults';

// Admin / Faculty Pages
import { FacultyDashboard } from '../pages/faculty/FacultyDashboard';
import { AdminDashboard } from '../pages/admin/AdminDashboard';
import { ManageExams } from '../pages/admin/ManageExams';
import { CreateExam } from '../pages/admin/CreateExam';
import { EditExam } from '../pages/admin/EditExam';
import { QuestionBank } from '../pages/admin/QuestionBank';
import { Students } from '../pages/admin/Students';
import { AdminExams } from '../pages/admin/AdminExams';
import { Submissions } from '../pages/admin/Submissions';
import { AdminResults } from '../pages/admin/AdminResults';
import { AiQuestionGenerator } from '../pages/faculty/AiQuestionGenerator';
import { DescriptiveGradingStudio } from '../pages/faculty/DescriptiveGradingStudio';

// Helper for backward compatibility: if a faculty user navigates to an admin-prefixed exam path, redirect to faculty equivalent
const RoleRedirect = ({ facultyTo, children }) => {
  const { isFaculty } = useAuth();
  const params = useParams();

  if (isFaculty && facultyTo) {
    const target = typeof facultyTo === 'function' ? facultyTo(params) : facultyTo;
    return <Navigate to={target} replace />;
  }

  return children;
};

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* ================= STUDENT ROUTES ================= */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <StudentDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/dashboard"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <StudentDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/exams"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <AvailableExams />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/exam/:id/instructions"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <ExamInstructions />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/exam/:id"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <ExamPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/results"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <PreviousResults />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/result/:id"
        element={
          <ProtectedRoute allowedRoles={['STUDENT', 'FACULTY', 'ADMIN']}>
            <ResultPage />
          </ProtectedRoute>
        }
      />
      {/* HYBRID result lookup: /student/result/hybrid/:examId uses examId as the :id param */}
      <Route
        path="/student/result/hybrid/:id"
        element={
          <ProtectedRoute allowedRoles={['STUDENT', 'FACULTY', 'ADMIN']}>
            <ResultPage />
          </ProtectedRoute>
        }
      />

      {/* ================= FACULTY ROUTES ================= */}
      <Route
        path="/faculty"
        element={
          <ProtectedRoute allowedRoles={['FACULTY', 'ADMIN']}>
            <FacultyDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/dashboard"
        element={
          <ProtectedRoute allowedRoles={['FACULTY', 'ADMIN']}>
            <FacultyDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/exams"
        element={
          <ProtectedRoute allowedRoles={['FACULTY', 'ADMIN']}>
            <ManageExams />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/exams/create"
        element={
          <ProtectedRoute allowedRoles={['FACULTY', 'ADMIN']}>
            <CreateExam />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/exams/:id/edit"
        element={
          <ProtectedRoute allowedRoles={['FACULTY', 'ADMIN']}>
            <EditExam />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/exams/:id"
        element={
          <ProtectedRoute allowedRoles={['FACULTY', 'ADMIN']}>
            <EditExam />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/questions"
        element={
          <ProtectedRoute allowedRoles={['FACULTY', 'ADMIN']}>
            <QuestionBank />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/ai-generator"
        element={
          <ProtectedRoute allowedRoles={['FACULTY', 'ADMIN']}>
            <AiQuestionGenerator />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/students"
        element={
          <ProtectedRoute allowedRoles={['FACULTY', 'ADMIN']}>
            <Students />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/assignments"
        element={
          <ProtectedRoute allowedRoles={['FACULTY', 'ADMIN']}>
            <ManageExams />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/results"
        element={
          <ProtectedRoute allowedRoles={['FACULTY', 'ADMIN']}>
            <AdminResults />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/grading-studio/:examId/:studentId"
        element={
          <ProtectedRoute allowedRoles={['FACULTY', 'ADMIN']}>
            <DescriptiveGradingStudio />
          </ProtectedRoute>
        }
      />

      {/* ================= ADMIN ROUTES ================= */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <Students />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/students"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <Students />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/exams"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AdminExams />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/exams/create"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <CreateExam />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/exams/:id"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <EditExam />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/questions"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <QuestionBank />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/ai-generator"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AiQuestionGenerator />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/submissions"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <Submissions />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/results"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AdminResults />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/grading-studio/:examId/:studentId"
        element={
          <ProtectedRoute allowedRoles={['ADMIN', 'FACULTY']}>
            <DescriptiveGradingStudio />
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
