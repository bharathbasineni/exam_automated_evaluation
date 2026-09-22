export const MOCK_QUESTIONS = [
  // Questions for exam-01 (Java Programming)
  {
    id: "q-java-001",
    examId: "exam-01",
    questionText: "Which of the following is not a primitive data type in Java?",
    options: [
      { id: "A", text: "int" },
      { id: "B", text: "float" },
      { id: "C", text: "String" },
      { id: "D", text: "boolean" }
    ],
    correctOption: "C",
    marks: 3,
    explanation: "String is a class and an object reference type in Java, not a primitive data type."
  },
  {
    id: "q-java-002",
    examId: "exam-01",
    questionText: "What is the size of an int data type in Java?",
    options: [
      { id: "A", text: "16-bit" },
      { id: "B", text: "32-bit" },
      { id: "C", text: "64-bit" },
      { id: "D", text: "8-bit" }
    ],
    correctOption: "B",
    marks: 3,
    explanation: "In Java, an int is a 32-bit signed two's complement integer."
  },
  {
    id: "q-java-003",
    examId: "exam-01",
    questionText: "Which keyword is used to prevent method overriding in Java?",
    options: [
      { id: "A", text: "static" },
      { id: "B", text: "final" },
      { id: "C", text: "abstract" },
      { id: "D", text: "protected" }
    ],
    correctOption: "B",
    marks: 3,
    explanation: "Declaring a method with the final keyword prevents it from being overridden by subclasses."
  },
  {
    id: "q-java-004",
    examId: "exam-01",
    questionText: "Which component of the Java runtime environment is responsible for executing bytecode?",
    options: [
      { id: "A", text: "JDK" },
      { id: "B", text: "JVM" },
      { id: "C", text: "JIT Compiler only" },
      { id: "D", text: "JDB" }
    ],
    correctOption: "B",
    marks: 3,
    explanation: "The Java Virtual Machine (JVM) provides the runtime environment in which Java bytecode can be executed."
  },
  {
    id: "q-java-005",
    examId: "exam-01",
    questionText: "Which collection interface allows duplicate elements in Java?",
    options: [
      { id: "A", text: "Set" },
      { id: "B", text: "List" },
      { id: "C", text: "Map" },
      { id: "D", text: "SortedSet" }
    ],
    correctOption: "B",
    marks: 3,
    explanation: "List is an ordered collection that allows duplicate elements, whereas Set does not."
  },
  {
    id: "q-java-006",
    examId: "exam-01",
    questionText: "What is the base class for all exceptions in Java?",
    options: [
      { id: "A", text: "java.lang.Throwable" },
      { id: "B", text: "java.lang.Exception" },
      { id: "C", text: "java.lang.Error" },
      { id: "D", text: "java.lang.RuntimeException" }
    ],
    correctOption: "A",
    marks: 3,
    explanation: "Throwable is the superclass of all errors and exceptions in the Java language."
  },
  {
    id: "q-java-007",
    examId: "exam-01",
    questionText: "Which access modifier gives the widest accessibility in Java?",
    options: [
      { id: "A", text: "protected" },
      { id: "B", text: "public" },
      { id: "C", text: "default" },
      { id: "D", text: "private" }
    ],
    correctOption: "B",
    marks: 3,
    explanation: "Members declared public are accessible from any class in any package."
  },
  {
    id: "q-java-008",
    examId: "exam-01",
    questionText: "Which operator is used to instantiate an object in Java?",
    options: [
      { id: "A", text: "alloc" },
      { id: "B", text: "new" },
      { id: "C", text: "create" },
      { id: "D", text: "instance" }
    ],
    correctOption: "B",
    marks: 3,
    explanation: "The new operator allocates memory for a new object and invokes its constructor."
  },
  {
    id: "q-java-009",
    examId: "exam-01",
    questionText: "Which of the following interfaces does not allow key duplication?",
    options: [
      { id: "A", text: "Map" },
      { id: "B", text: "List" },
      { id: "C", text: "Collection" },
      { id: "D", text: "ArrayList" }
    ],
    correctOption: "A",
    marks: 3,
    explanation: "A Map cannot contain duplicate keys; each key maps to at most one value."
  },
  {
    id: "q-java-010",
    examId: "exam-01",
    questionText: "What is the return type of the hashCode() method defined in java.lang.Object?",
    options: [
      { id: "A", text: "long" },
      { id: "B", text: "int" },
      { id: "C", text: "String" },
      { id: "D", text: "void" }
    ],
    correctOption: "B",
    marks: 3,
    explanation: "The hashCode() method returns an int value representing the hash code of the object."
  },

  // Questions for exam-02 (Database Management Systems)
  {
    id: "q-dbms-001",
    examId: "exam-02",
    questionText: "What does the 'A' stand for in ACID properties of a transaction?",
    options: [
      { id: "A", text: "Atomicity" },
      { id: "B", text: "Accuracy" },
      { id: "C", text: "Accessibility" },
      { id: "D", text: "Availability" }
    ],
    correctOption: "A",
    marks: 3,
    explanation: "Atomicity guarantees that all operations within a transaction are completed successfully or none are."
  },
  {
    id: "q-dbms-002",
    examId: "exam-02",
    questionText: "Which normal form deals with eliminating transitive dependencies?",
    options: [
      { id: "A", text: "First Normal Form (1NF)" },
      { id: "B", text: "Second Normal Form (2NF)" },
      { id: "C", text: "Third Normal Form (3NF)" },
      { id: "D", text: "Boyce-Codd Normal Form (BCNF)" }
    ],
    correctOption: "C",
    marks: 3,
    explanation: "A relation is in 3NF if it is in 2NF and has no transitive dependencies on candidate keys."
  }
];

export const getStoredQuestions = () => {
  const data = localStorage.getItem("evaluationengine_questions") || localStorage.getItem("eduassess_questions");
  if (!data) {
    localStorage.setItem("evaluationengine_questions", JSON.stringify(MOCK_QUESTIONS));
    return MOCK_QUESTIONS;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    return MOCK_QUESTIONS;
  }
};

export const saveStoredQuestions = (questions) => {
  localStorage.setItem("evaluationengine_questions", JSON.stringify(questions));
};
