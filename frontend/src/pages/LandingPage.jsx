import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import {
  GraduationCap,
  ShieldCheck,
  Server,
  Zap,
  Clock,
  CheckCircle2,
  Layers,
  ArrowRight,
  Cpu,
  Database,
  BarChart2
} from 'lucide-react';

export const LandingPage = () => {
  const { isAuthenticated, isStudent, isFaculty, isAdmin, login } = useAuth();
  const navigate = useNavigate();

  const handleQuickLogin = async (role) => {
    try {
      if (role === 'STUDENT') {
        await login('student@gmail.com', 'password123');
        navigate('/student');
      } else if (role === 'FACULTY') {
        await login('faculty@gmail.com', 'password123');
        navigate('/faculty');
      } else {
        await login('admin@gmail.com', 'adminpassword');
        navigate('/admin');
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="layout-public">
      <Navbar />

      {/* Hero Section */}
      <section
        style={{
          backgroundColor: 'var(--surface)',
          padding: '3rem 0 2.5rem',
          borderBottom: '1px solid var(--border)'
        }}
      >
        <div className="app-container" style={{ textAlign: 'center', maxWidth: '800px' }}>
          <div style={{ display: 'inline-flex', marginBottom: '1rem' }}>
            <Badge variant="primary">
              ONLINE EXAMINATION PLATFORM • PS012
            </Badge>
          </div>

          <h1
            style={{
              fontSize: '2rem',
              fontWeight: 700,
              color: 'var(--text-primary)',
              letterSpacing: '-0.02em',
              marginBottom: '0.875rem'
            }}
          >
            Exam Evaluation Engine
          </h1>

          <p
            style={{
              fontSize: '1rem',
              color: 'var(--text-secondary)',
              marginBottom: '1.75rem',
              lineHeight: 1.5
            }}
          >
            Distributed Online Examination and Automated Evaluation Engine. Secure test sessions, timed question delivery, and instant automated grading.
          </p>

          {/* Action CTAs */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '1rem',
              marginBottom: '2.5rem'
            }}
          >
            {isAuthenticated ? (
              <Button
                variant="primary"
                size="lg"
                icon={ArrowRight}
                onClick={() => navigate(isAdmin ? '/admin' : isFaculty ? '/faculty' : '/student')}
              >
                Go to {isAdmin ? 'Admin Dashboard' : isFaculty ? 'Faculty Dashboard' : 'Student Dashboard'}
              </Button>
            ) : (
              <>
                <Button
                  variant="primary"
                  size="md"
                  icon={GraduationCap}
                  onClick={() => handleQuickLogin('STUDENT')}
                >
                  Student Portal
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  icon={Layers}
                  onClick={() => handleQuickLogin('FACULTY')}
                >
                  Faculty Portal
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  icon={ShieldCheck}
                  onClick={() => handleQuickLogin('ADMIN')}
                >
                  Administrator Portal
                </Button>
                <Link to="/login" className="btn btn-outline">
                  Sign In
                </Link>
              </>
            )}
          </div>

          {/* Quick microservices badge pills */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '0.75rem',
              fontSize: '0.75rem',
              color: 'var(--text-muted)'
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <CheckCircle2 size={13} style={{ color: 'var(--success)' }} /> Eureka Service Discovery
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <CheckCircle2 size={13} style={{ color: 'var(--success)' }} /> Spring API Gateway (:8080)
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <CheckCircle2 size={13} style={{ color: 'var(--success)' }} /> Automated Evaluation Engine
            </span>
          </div>
        </div>
      </section>

      {/* Architecture Overview Section */}
      <section style={{ padding: '2.5rem 0', backgroundColor: 'var(--surface-muted)' }}>
        <div className="app-container">
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <h2 className="section-title" style={{ marginBottom: '0.25rem' }}>
              Service-Oriented Architecture
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
              Decoupled Spring Boot microservices behind a central API Gateway.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '1rem'
            }}
          >
            <div className="card" style={{ borderLeft: '3px solid var(--primary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <Server size={18} style={{ color: 'var(--primary)' }} />
                <h4 style={{ fontWeight: 600, fontSize: '0.9rem' }}>API Gateway</h4>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Port 8080. Unified entrypoint routing client requests to Auth, Exam, Submission, and Evaluation services.
              </p>
            </div>

            <div className="card" style={{ borderLeft: '3px solid var(--success)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <ShieldCheck size={18} style={{ color: 'var(--success)' }} />
                <h4 style={{ fontWeight: 600, fontSize: '0.9rem' }}>Auth Service</h4>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                User registration, credential verification, and Bearer JWT issuance for role-based authorization.
              </p>
            </div>

            <div className="card" style={{ borderLeft: '3px solid var(--warning)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <Database size={18} style={{ color: 'var(--warning)' }} />
                <h4 style={{ fontWeight: 600, fontSize: '0.9rem' }}>Exam Service</h4>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Exam metadata, schedule lifecycle, question repository, and multiple-choice options.
              </p>
            </div>

            <div className="card" style={{ borderLeft: '3px solid var(--review)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <Cpu size={18} style={{ color: 'var(--review)' }} />
                <h4 style={{ fontWeight: 600, fontSize: '0.9rem' }}>Evaluation Engine</h4>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Automated score computation, pass/fail grading, answer sheet archiving, and analytics.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Role Features Grid */}
      <section style={{ padding: '2.5rem 0' }}>
        <div className="app-container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '2rem'
            }}
          >
            {/* Student Features */}
            <div className="card" style={{ padding: '2rem' }}>
              <div
                style={{
                  display: 'inline-flex',
                  padding: '0.5rem',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--primary-light)',
                  color: 'var(--primary)',
                  marginBottom: '1rem'
                }}
              >
                <GraduationCap size={24} />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                For Students
              </h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
                Clean, distraction-free examination environment optimized for academic tests.
              </p>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.875rem' }}>
                <li style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle2 size={16} style={{ color: 'var(--success)' }} />
                  Live countdown timer with automatic submission on expiration
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle2 size={16} style={{ color: 'var(--success)' }} />
                  Interactive Question Navigator palette (Answered, Unanswered, Review)
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle2 size={16} style={{ color: 'var(--success)' }} />
                  Instant scoring and question-by-question explanations
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle2 size={16} style={{ color: 'var(--success)' }} />
                  Comprehensive historical performance records
                </li>
              </ul>
            </div>

            {/* Admin Features */}
            <div className="card" style={{ padding: '2rem' }}>
              <div
                style={{
                  display: 'inline-flex',
                  padding: '0.5rem',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--danger-light)',
                  color: 'var(--danger)',
                  marginBottom: '1rem'
                }}
              >
                <ShieldCheck size={24} />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                For Faculty & Administrators
              </h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
                Robust assessment orchestration and automated evaluation control center.
              </p>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.875rem' }}>
                <li style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle2 size={16} style={{ color: 'var(--success)' }} />
                  Create, edit, publish and unpublish examinations
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle2 size={16} style={{ color: 'var(--success)' }} />
                  Centralized Question Bank with multiple-choice configuration
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle2 size={16} style={{ color: 'var(--success)' }} />
                  Real-time submission monitoring and grade distributions
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle2 size={16} style={{ color: 'var(--success)' }} />
                  Pass/fail thresholds and instant result analytics
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};
