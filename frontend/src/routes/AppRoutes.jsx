import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';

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

// Admin Pages
import { AdminDashboard } from '../pages/admin/AdminDashboard';
import { ManageExams } from '../pages/admin/ManageExams';
import { CreateExam } from '../pages/admin/CreateExam';
import { EditExam } from '../pages/admin/EditExam';
import { QuestionBank } from '../pages/admin/QuestionBank';
import { Students } from '../pages/admin/Students';
import { Submissions } from '../pages/admin/Submissions';
import { AdminResults } from '../pages/admin/AdminResults';

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Student Protected Routes */}
      <Route
        path="/student"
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
        path="/student/result/:id"
        element={
          <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN', 'FACULTY']}>
            <ResultPage />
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

      {/* Admin / Faculty Protected Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['ADMIN', 'FACULTY']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/exams"
        element={
          <ProtectedRoute allowedRoles={['ADMIN', 'FACULTY']}>
            <ManageExams />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/exams/create"
        element={
          <ProtectedRoute allowedRoles={['ADMIN', 'FACULTY']}>
            <CreateExam />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/exams/:id"
        element={
          <ProtectedRoute allowedRoles={['ADMIN', 'FACULTY']}>
            <EditExam />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/questions"
        element={
          <ProtectedRoute allowedRoles={['ADMIN', 'FACULTY']}>
            <QuestionBank />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/students"
        element={
          <ProtectedRoute allowedRoles={['ADMIN', 'FACULTY']}>
            <Students />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/submissions"
        element={
          <ProtectedRoute allowedRoles={['ADMIN', 'FACULTY']}>
            <Submissions />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/results"
        element={
          <ProtectedRoute allowedRoles={['ADMIN', 'FACULTY']}>
            <AdminResults />
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
