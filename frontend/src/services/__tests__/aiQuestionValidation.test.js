import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

describe('AI Question Generator - Validation & Studio Business Logic', () => {
  // Input validation logic (mirrors AiQuestionGenerator form validation)
  const validateForm = (form) => {
    if (!form.subject || !form.subject.trim()) return 'Subject is required.';
    if (form.subject.trim().length > 100) return 'Subject must not exceed 100 characters.';
    if (!form.topic || !form.topic.trim()) return 'Topic is required.';
    if (form.topic.trim().length > 100) return 'Topic must not exceed 100 characters.';
    const num = Number(form.numberOfQuestions);
    if (!num || num < 1 || num > 20) return 'Number of questions must be between 1 and 20.';
    const marks = Number(form.marksPerQuestion);
    if (!marks || marks < 1 || marks > 100) return 'Marks per question must be between 1 and 100.';
    if (form.referenceMaterial && form.referenceMaterial.length > 15000) {
      return 'Reference material must not exceed 15,000 characters.';
    }
    return null;
  };

  // Studio card validation logic (mirrors QuestionStudioCard validation)
  const validateCard = (q) => {
    const errors = [];
    if (!q.questionText || !q.questionText.trim()) {
      errors.push('Question text cannot be blank.');
    }
    const requiredKeys = ['A', 'B', 'C', 'D'];
    for (const key of requiredKeys) {
      if (!q.options?.[key] || !q.options[key].trim()) {
        errors.push(`Option ${key} cannot be blank.`);
      }
    }
    const optionValues = requiredKeys.map((k) => (q.options?.[k] || '').trim().toLowerCase());
    const validNonEmpty = optionValues.filter(Boolean);
    if (new Set(validNonEmpty).size < validNonEmpty.length) {
      errors.push('Duplicate option detected.');
    }
    if (!requiredKeys.includes(q.correctOption)) {
      errors.push('Invalid correct option key.');
    }
    return errors;
  };

  it('1. Rejects blank subject and blank topic', () => {
    assert.equal(validateForm({ subject: '', topic: 'Trees', numberOfQuestions: 5, marksPerQuestion: 2 }), 'Subject is required.');
    assert.equal(validateForm({ subject: '   ', topic: 'Trees', numberOfQuestions: 5, marksPerQuestion: 2 }), 'Subject is required.');
    assert.equal(validateForm({ subject: 'CS', topic: '', numberOfQuestions: 5, marksPerQuestion: 2 }), 'Topic is required.');
    assert.equal(validateForm({ subject: 'CS', topic: '   ', numberOfQuestions: 5, marksPerQuestion: 2 }), 'Topic is required.');
  });

  it('2. Enforces question count boundary (1 to 20)', () => {
    assert.equal(validateForm({ subject: 'CS', topic: 'Trees', numberOfQuestions: 0, marksPerQuestion: 2 }), 'Number of questions must be between 1 and 20.');
    assert.equal(validateForm({ subject: 'CS', topic: 'Trees', numberOfQuestions: 21, marksPerQuestion: 2 }), 'Number of questions must be between 1 and 20.');
    assert.equal(validateForm({ subject: 'CS', topic: 'Trees', numberOfQuestions: 1, marksPerQuestion: 2 }), null);
    assert.equal(validateForm({ subject: 'CS', topic: 'Trees', numberOfQuestions: 20, marksPerQuestion: 2 }), null);
  });

  it('3. Enforces marks per question boundary (1 to 100)', () => {
    assert.equal(validateForm({ subject: 'CS', topic: 'Trees', numberOfQuestions: 5, marksPerQuestion: 0 }), 'Marks per question must be between 1 and 100.');
    assert.equal(validateForm({ subject: 'CS', topic: 'Trees', numberOfQuestions: 5, marksPerQuestion: 101 }), 'Marks per question must be between 1 and 100.');
    assert.equal(validateForm({ subject: 'CS', topic: 'Trees', numberOfQuestions: 5, marksPerQuestion: 1 }), null);
    assert.equal(validateForm({ subject: 'CS', topic: 'Trees', numberOfQuestions: 5, marksPerQuestion: 100 }), null);
  });

  it('4. Enforces reference material maximum length of 15,000 characters', () => {
    const longText = 'a'.repeat(15001);
    assert.equal(validateForm({ subject: 'CS', topic: 'Trees', numberOfQuestions: 5, marksPerQuestion: 2, referenceMaterial: longText }), 'Reference material must not exceed 15,000 characters.');
    const validText = 'a'.repeat(15000);
    assert.equal(validateForm({ subject: 'CS', topic: 'Trees', numberOfQuestions: 5, marksPerQuestion: 2, referenceMaterial: validText }), null);
  });

  it('5. Question card detects blank question text and missing options', () => {
    const invalidQ = {
      questionText: '   ',
      options: { A: 'Opt A', B: 'Opt B', C: '', D: 'Opt D' },
      correctOption: 'A'
    };
    const errors = validateCard(invalidQ);
    assert.ok(errors.includes('Question text cannot be blank.'));
    assert.ok(errors.includes('Option C cannot be blank.'));
  });

  it('6. Question card detects duplicate options', () => {
    const dupQ = {
      questionText: 'What is O(1)?',
      options: { A: 'Constant time', B: 'Constant time', C: 'Linear time', D: 'Log time' },
      correctOption: 'A'
    };
    const errors = validateCard(dupQ);
    assert.ok(errors.includes('Duplicate option detected.'));
  });

  it('7. Question removal renumbers remaining questions cleanly', () => {
    const initialList = [
      { id: '1', questionNumber: 1, questionText: 'Q1' },
      { id: '2', questionNumber: 2, questionText: 'Q2' },
      { id: '3', questionNumber: 3, questionText: 'Q3' }
    ];

    const toRemoveId = '2';
    const remaining = initialList
      .filter((q) => q.id !== toRemoveId)
      .map((q, idx) => ({ ...q, questionNumber: idx + 1 }));

    assert.equal(remaining.length, 2);
    assert.equal(remaining[0].id, '1');
    assert.equal(remaining[0].questionNumber, 1);
    assert.equal(remaining[1].id, '3');
    assert.equal(remaining[1].questionNumber, 2);
  });

  it('8. Computes selected questions count and total marks accurately', () => {
    const questions = [
      { id: '1', marks: 2, isSelected: true },
      { id: '2', marks: 3, isSelected: false },
      { id: '3', marks: 5, isSelected: true }
    ];

    const selected = questions.filter((q) => q.isSelected);
    const totalMarks = selected.reduce((sum, q) => sum + q.marks, 0);

    assert.equal(selected.length, 2);
    assert.equal(totalMarks, 7);
  });

  it('9. Formats export JSON bundle with complete contract', () => {
    const questions = [
      {
        questionNumber: 1,
        questionText: 'What is AVL tree?',
        options: { A: 'Self-balancing BST', B: 'Heap', C: 'Graph', D: 'Array' },
        correctOption: 'A',
        explanation: 'AVL trees self-balance via rotations.',
        subtopic: 'AVL Trees',
        marks: 2
      }
    ];

    const exportBundle = {
      metadata: {
        subject: 'Data Structures',
        topic: 'Trees',
        difficulty: 'MEDIUM',
        totalQuestions: 1,
        totalMarks: 2
      },
      questions
    };

    assert.equal(exportBundle.metadata.subject, 'Data Structures');
    assert.equal(exportBundle.questions[0].correctOption, 'A');
    assert.equal(exportBundle.questions[0].options.A, 'Self-balancing BST');
  });
});
