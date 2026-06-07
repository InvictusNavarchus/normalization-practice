/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Scenario, TableRow, FunctionalDependency } from '../types';

// Simple deterministic seedable random number generator
class SeededRandom {
  private seed: number;
  constructor(seed: number) {
    this.seed = seed;
  }
  // Returns 0 to 1
  next(): number {
    const x = Math.sin(this.seed++) * 10000;
    return x - Math.floor(x);
  }
  // Returns integer [min, max]
  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }
  // Selects random element from array
  choose<T>(arr: T[]): T {
    return arr[this.nextInt(0, arr.length - 1)];
  }
  // Chooses multiple unique elements from array
  chooseMultiple<T>(arr: T[], count: number): T[] {
    const shuffled = [...arr].sort(() => this.next() - 0.5);
    return shuffled.slice(0, count);
  }
}

const FIRST_NAMES = ["Emma", "Liam", "Olivia", "Noah", "Sophia", "Jackson", "Ava", "Lucas", "Isabella", "Oliver", "Mia", "Ethan"];
const LAST_NAMES = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez", "Hernandez", "Lopez"];
const MAJORS = [
  { code: "CS", name: "Computer Science" },
  { code: "EE", name: "Electrical Engineering" },
  { code: "MATH", name: "Mathematics" },
  { code: "PHYS", name: "Physics" },
  { code: "BUS", name: "Business Administration" },
  { code: "BIO", name: "Biology" }
];
const PRODUCTS = [
  { id: "P201", name: "Ergonomic Keyboard", price: 89, category: "Electronics" },
  { id: "P405", name: "Wireless Mouse", price: 45, category: "Electronics" },
  { id: "P112", name: "4K LED Monitor", price: 349, category: "Hardware" },
  { id: "P904", name: "USB-C Travel Hub", price: 29, category: "Accessories" },
  { id: "P302", name: "Noise-Canceling Headphones", price: 199, category: "Audio" },
  { id: "P771", name: "Standing Desk Converter", price: 150, category: "Furniture" },
  { id: "P802", name: "Ortopedic Desk Chair", price: 280, category: "Furniture" }
];
const COURSES = [
  { id: "CS-101", title: "Intro to Programming", deptColor: "emerald" },
  { id: "CS-302", title: "Database Systems", deptColor: "blue" },
  { id: "EE-210", title: "Digital Circuit Design", deptColor: "indigo" },
  { id: "MATH-151", title: "Calculus I", deptColor: "purple" },
  { id: "MATH-320", title: "Linear Algebra", deptColor: "violet" },
  { id: "PHYS-201", title: "Classical Mechanics", deptColor: "orange" }
];
const INSTRUCTORS = [
  { name: "Dr. Alan Turing", room: "Turing Lab-301" },
  { name: "Dr. Grace Hopper", room: "Hopper Suite-204" },
  { name: "Dr. Claude Shannon", room: "Shannon Hall-105" },
  { name: "Dr. Ada Lovelace", room: "Lovelace Tower-412" },
  { name: "Dr. Emmy Noether", room: "Noether annex-110" }
];
const DIAGNOSES = [
  { code: "D12", desc: "Acute Bronchitis", dept: "Pulmonology" },
  { code: "D44", desc: "Type 2 Diabetes Mellitus", dept: "Endocrinology" },
  { code: "D81", desc: "Hypertensive Crisis", dept: "Cardiology" },
  { code: "D09", desc: "Migraine with Aura", dept: "Neurology" },
  { code: "D67", desc: "Carpal Tunnel Syndrome", dept: "Orthopedics" }
];
const DOCTORS = [
  { id: "DOC-11", name: "Dr. Jonas Salk", specialty: "Immunology" },
  { id: "DOC-24", name: "Dr. Virginia Apgar", specialty: "Anesthesiology" },
  { id: "DOC-37", name: "Dr. Elizabeth Blackwell", specialty: "Pediatrics" },
  { id: "DOC-49", name: "Dr. Sigmund Freud", specialty: "Psychiatry" },
  { id: "DOC-08", name: "Dr. William Osler", specialty: "Internal Medicine" }
];

export const scenarios: Scenario[] = [
  {
    id: "online_store",
    name: "Online Store Invoicing",
    description: "Manage sales orders, itemized lines, products, and customer contacts. Address partial dependencies on order lines and transitive dependencies of customer contact details.",
    themeColor: "indigo",
    unnormalizedAttributes: ["OrderID", "CustomerEmail", "CustomerName", "CustomerPhone", "OrderDate", "ProductIDs", "ProductNames", "UnitPrices", "Quantities"],
    generateData: (seedValue: number) => {
      const rng = new SeededRandom(seedValue);

      // We will generate 3-4 distinct orders
      const orderCount = rng.nextInt(3, 4);
      const orders = [];
      const unfRows: TableRow[] = [];

      // Generate a set of dynamic customers
      const customers = Array.from({ length: 3 }, (_, i) => {
        const fName = rng.choose(FIRST_NAMES);
        const lName = rng.choose(LAST_NAMES);
        const email = `${fName.toLowerCase()}.${lName.toLowerCase()}@email-client.com`;
        const phone = `(555) ${rng.nextInt(100, 999)}-${rng.nextInt(1000, 9990)}`;
        return {
          id: `CUST-60${i+1}`,
          name: `${fName} ${lName}`,
          email,
          phone
        };
      });

      // Selection of products for exercise context
      const activeProducts = rng.chooseMultiple(PRODUCTS, 4);

      for (let i = 0; i < orderCount; i++) {
        const orderId = `ORD-${5000 + i * 243 + rng.nextInt(10, 99)}`;
        const customer = rng.choose(customers);
        const orderDate = `2026-06-${rng.nextInt(10, 28).toString().padStart(2, '0')}`;

        // Each order has 2-3 items
        const itemCount = rng.nextInt(2, 3);
        const selectedProds = rng.chooseMultiple(activeProducts, itemCount);
        const quantities = selectedProds.map(() => rng.nextInt(1, 4));

        orders.push({
          orderId,
          customer,
          orderDate,
          products: selectedProds,
          quantities
        });

        // Unnormalized format (Multi-valued comma-separated lists in some columns)
        unfRows.push({
          OrderID: orderId,
          CustomerEmail: customer.email,
          CustomerName: customer.name,
          CustomerPhone: customer.phone,
          OrderDate: orderDate,
          ProductIDs: selectedProds.map(p => p.id).join(", "),
          ProductNames: selectedProds.map(p => p.name).join(", "),
          UnitPrices: selectedProds.map(p => `$${p.price}`).join(", "),
          Quantities: quantities.join(", ")
        });
      }

      const attributes = ["OrderID", "CustomerEmail", "CustomerName", "CustomerPhone", "OrderDate", "ProductID", "ProductName", "UnitPrice", "Quantity"];
      
      const fds: FunctionalDependency[] = [
        { id: "fd1", lhs: ["OrderID", "ProductID"], rhs: ["Quantity"] },
        { id: "fd2", lhs: ["OrderID"], rhs: ["CustomerEmail", "OrderDate"] },
        { id: "fd3", lhs: ["CustomerEmail"], rhs: ["CustomerName", "CustomerPhone"] },
        { id: "fd4", lhs: ["ProductID"], rhs: ["ProductName", "UnitPrice"] }
      ];

      const candidateKeys = [["OrderID", "ProductID"]];

      // 1NF: Split arrays into single rows, columns are singleProductID rather than list, key becomes composite
      const oneNfRows: TableRow[] = [];
      orders.forEach(o => {
        o.products.forEach((p, idx) => {
          oneNfRows.push({
            OrderID: o.orderId,
            CustomerEmail: o.customer.email,
            CustomerName: o.customer.name,
            CustomerPhone: o.customer.phone,
            OrderDate: o.orderDate,
            ProductID: p.id,
            ProductName: p.name,
            UnitPrice: p.price,
            Quantity: o.quantities[idx]
          });
        });
      });

      // 2NF: Split tables based on partial dependency on sub-keys OrderID and ProductID
      // Table 1: StoreOrders {OrderID} -> CustomerEmail, OrderDate (violates 3NF due to CustomerEmail -> CustomerName, CustomerPhone)
      const storeOrdersRows = orders.map(o => ({
        OrderID: o.orderId,
        CustomerEmail: o.customer.email,
        CustomerName: o.customer.name,
        CustomerPhone: o.customer.phone,
        OrderDate: o.orderDate
      }));

      // Table 2: StoreProducts {ProductID} -> ProductName, UnitPrice (2NF ok, 3NF ok)
      const storeProductsRows = activeProducts.map(p => ({
        ProductID: p.id,
        ProductName: p.name,
        UnitPrice: p.price
      }));

      // Table 3: OrderLines {OrderID, ProductID} -> Quantity (2NF ok, 3NF ok)
      const orderLinesRows: TableRow[] = [];
      orders.forEach(o => {
        o.products.forEach((p, idx) => {
          orderLinesRows.push({
            OrderID: o.orderId,
            ProductID: p.id,
            Quantity: o.quantities[idx]
          });
        });
      });

      // 3NF: Resolve transitive dependencies inside Orders table: CustomerEmail determines StudentName, Phone
      // Table 1a: OrdersResidual {OrderID} -> CustomerEmail, OrderDate
      const finalOrdersRows = orders.map(o => ({
        OrderID: o.orderId,
        CustomerEmail: o.customer.email,
        OrderDate: o.orderDate
      }));

      // Table 1b: Customers {CustomerEmail} -> CustomerName, CustomerPhone
      const finalCustomerRows = customers.map(c => ({
        CustomerEmail: c.email,
        CustomerName: c.name,
        CustomerPhone: c.phone
      }));

      return {
        unfRows,
        attributes,
        fds,
        candidateKeys,
        oneNfDecomposition: {
          explanation: "In UNF, multiple products, prices, and quantities are crammed into comma-separated lists within a single row. To move to 1NF, we flatten the table so that every row contains only atomic (individual) values, resulting in multiple records per order with a Composite Primary Key: {OrderID, ProductID}.",
          primaryKey: ["OrderID", "ProductID"],
          rows: oneNfRows
        },
        twoNfDecomposition: {
          tables: [
            {
              id: "2nf_order_header",
              name: "Sales_Orders",
              attributes: ["OrderID", "CustomerEmail", "CustomerName", "CustomerPhone", "OrderDate"],
              primaryKey: ["OrderID"],
              rows: storeOrdersRows,
              explanation: "This table isolates customer details and order dates, which depend solely on the partial key 'OrderID' rather than the full key {OrderID, ProductID}."
            },
            {
              id: "2nf_catalog_product",
              name: "Products",
              attributes: ["ProductID", "ProductName", "UnitPrice"],
              primaryKey: ["ProductID"],
              rows: storeProductsRows,
              explanation: "Product titles and catalog prices depend solely on 'ProductID' (a partial key). Isolating them removes partial dependency violations and prevents product catalog redundancy."
            },
            {
              id: "2nf_order_items",
              name: "Order_Line_Details",
              attributes: ["OrderID", "ProductID", "Quantity"],
              primaryKey: ["OrderID", "ProductID"],
              rows: orderLinesRows,
              explanation: "Keeps purely lines which represent full dependencies on both order ID and catalog product code. Safe in 2NF."
            }
          ]
        },
        threeNfDecomposition: {
          tables: [
            {
              id: "3nf_orders_clean",
              name: "Orders_Chronology",
              attributes: ["OrderID", "CustomerEmail", "OrderDate"],
              primaryKey: ["OrderID"],
              rows: finalOrdersRows,
              explanation: "In 2NF, OrderID → CustomerEmail → CustomerName (transitive). Removing CustomerName and CustomerPhone to a lookup sheet eliminates transitive dependencies."
            },
            {
              id: "3nf_customers",
              name: "Customers_Registry",
              attributes: ["CustomerEmail", "CustomerName", "CustomerPhone"],
              primaryKey: ["CustomerEmail"],
              rows: finalCustomerRows,
              explanation: "Store customer descriptive files indexed under their unique Email, avoiding repeating customer details across identical ordering profiles."
            },
            {
              id: "3nf_products",
              name: "Products_Catalog",
              attributes: ["ProductID", "ProductName", "UnitPrice"],
              primaryKey: ["ProductID"],
              rows: storeProductsRows,
              explanation: "Preserved from 2NF, as there are no transitive functional dependencies inside (all non-prime fields depend directly and solely on ProductID)."
            },
            {
              id: "3nf_order_lines",
              name: "Order_Details_Link",
              attributes: ["OrderID", "ProductID", "Quantity"],
              primaryKey: ["OrderID", "ProductID"],
              rows: orderLinesRows,
              explanation: "Preserved from 2NF, as there are no transitive functional dependencies (only Quantity, which depends fully on {OrderID, ProductID})."
            }
          ]
        }
      };
    }
  },
  {
    id: "uni_enrollment",
    name: "University Class Enrollments",
    description: "Model academic enrollment logs where students enroll in multiple courses. Resolve 2NF partial dependencies on course descriptors and 3NF transitive dependencies of major identifiers.",
    themeColor: "emerald",
    unnormalizedAttributes: ["StudentID", "StudentName", "MajorCode", "MajorName", "CourseIDList", "CourseTitles", "GradeList", "Instructors"],
    generateData: (seedValue: number) => {
      const rng = new SeededRandom(seedValue);

      // Generate 3 unique students
      const studentCount = 3;
      const students = Array.from({ length: studentCount }, (_, i) => {
        const major = rng.choose(MAJORS);
        return {
          id: `STU-940${i+1}`,
          name: `${rng.choose(FIRST_NAMES)} ${rng.choose(LAST_NAMES)}`,
          majorCode: major.code,
          majorName: major.name
        };
      });

      // Active courses
      const activeCourses = rng.chooseMultiple(COURSES, 4);
      const instructors = rng.chooseMultiple(INSTRUCTORS, activeCourses.length);

      const enrollments = [];
      const unfRows: TableRow[] = [];

      for (let i = 0; i < studentCount; i++) {
        const student = students[i];
        
        // Enroll in 2 courses
        const studsCourses = rng.chooseMultiple(activeCourses, 2);
        const grades = studsCourses.map(() => rng.choose(["A", "B+", "B", "C+", "A-"]));

        enrollments.push({
          student,
          courses: studsCourses,
          grades
        });

        // UNF Multi-valued listing
        unfRows.push({
          StudentID: student.id,
          StudentName: student.name,
          MajorCode: student.majorCode,
          MajorName: student.majorName,
          CourseIDList: studsCourses.map(c => c.id).join(", "),
          CourseTitles: studsCourses.map(c => c.title).join(", "),
          GradeList: grades.join(", "),
          Instructors: studsCourses.map((_, idx) => instructors[idx].name).join(", ")
        });
      }

      const attributes = ["StudentID", "StudentName", "MajorCode", "MajorName", "CourseID", "CourseTitle", "Grade", "InstructorName", "InstructorRoom"];

      const fds: FunctionalDependency[] = [
        { id: "fd1", lhs: ["StudentID", "CourseID"], rhs: ["Grade"] },
        { id: "fd2", lhs: ["StudentID"], rhs: ["StudentName", "MajorCode"] },
        { id: "fd3", lhs: ["MajorCode"], rhs: ["MajorName"] },
        { id: "fd4", lhs: ["CourseID"], rhs: ["CourseTitle", "InstructorName"] },
        { id: "fd5", lhs: ["InstructorName"], rhs: ["InstructorRoom"] }
      ];

      const candidateKeys = [["StudentID", "CourseID"]];

      // 1NF: Splitting classes
      const oneNfRows: TableRow[] = [];
      enrollments.forEach(e => {
        e.courses.forEach((c, idx) => {
          const instructor = instructors[idx % instructors.length];
          oneNfRows.push({
            StudentID: e.student.id,
            StudentName: e.student.name,
            MajorCode: e.student.majorCode,
            MajorName: e.student.majorName,
            CourseID: c.id,
            CourseTitle: c.title,
            Grade: e.grades[idx],
            InstructorName: instructor.name,
            InstructorRoom: instructor.room
          });
        });
      });

      // 2NF Tables: Eliminate Partial dependencies on StudentID and CourseID
      // T1 (Students info): StudentID -> StudentName, MajorCode, MajorName
      const student2NfRows = students.map(s => ({
        StudentID: s.id,
        StudentName: s.name,
        MajorCode: s.majorCode,
        MajorName: s.majorName
      }));

      // T2 (Courses info): CourseID -> CourseTitle, InstructorName, InstructorRoom
      const course2NfRows = activeCourses.map((c, idx) => {
        const inst = instructors[idx % instructors.length];
        return {
          CourseID: c.id,
          CourseTitle: c.title,
          InstructorName: inst.name,
          InstructorRoom: inst.room
        };
      });

      // T3 (Grades table): Academic composite records: StudentID, CourseID -> Grade
      const grade2NfRows: TableRow[] = [];
      enrollments.forEach(e => {
        e.courses.forEach((c, idx) => {
          grade2NfRows.push({
            StudentID: e.student.id,
            CourseID: c.id,
            Grade: e.grades[idx]
          });
        });
      });

      // 3NF Tables: Eliminate transitive dependencies:
      // T1 (Student 2NF) contains: StudentID -> MajorCode -> MajorName. (Resolve to StudentID -> MajorCode and MajorCode -> MajorName)
      const finalStudentsRows = students.map(s => ({
        StudentID: s.id,
        StudentName: s.name,
        MajorCode: s.majorCode
      }));

      const finalMajorsRows = Array.from(new Set(students.map(s => s.majorCode))).map(code => {
        const m = MAJORS.find(maj => maj.code === code);
        return {
          MajorCode: code,
          MajorName: m ? m.name : "Engineering Science"
        };
      });

      // T2 (Courses 2NF) contains CourseID -> InstructorName -> InstructorRoom. (Resolve to CourseID -> InstructorName and InstructorName -> InstructorRoom)
      const finalCoursesRows = activeCourses.map((c, idx) => {
        const inst = instructors[idx % instructors.length];
        return {
          CourseID: c.id,
          CourseTitle: c.title,
          InstructorName: inst.name
        };
      });

      const finalInstructorsRows = instructors.map(inst => ({
        InstructorName: inst.name,
        InstructorRoom: inst.room
      }));

      return {
        unfRows,
        attributes,
        fds,
        candidateKeys,
        oneNfDecomposition: {
          explanation: "In pre-normalized table structures, listings of classes are stacked into list groups within a single tuple. Moving to 1NF requires expanding student tuples into multiple atomic rows, creating entry lines indexed under StudentID + CourseID.",
          primaryKey: ["StudentID", "CourseID"],
          rows: oneNfRows
        },
        twoNfDecomposition: {
          tables: [
            {
              id: "2nf_students",
              name: "Student_Profiles",
              attributes: ["StudentID", "StudentName", "MajorCode", "MajorName"],
              primaryKey: ["StudentID"],
              rows: student2NfRows,
              explanation: "Extracts descriptive accounts of student identifiers that depend strictly on StudentID (a partial key of StudentID + CourseID)."
            },
            {
              id: "2nf_courses",
              name: "Curriculum_Offering",
              attributes: ["CourseID", "CourseTitle", "InstructorName", "InstructorRoom"],
              primaryKey: ["CourseID"],
              rows: course2NfRows,
              explanation: "Separates syllabus files related directly to CourseID. Solves partial key relationships on enrollment columns."
            },
            {
              id: "2nf_grades",
              name: "Enrollment_Grades",
              attributes: ["StudentID", "CourseID", "Grade"],
              primaryKey: ["StudentID", "CourseID"],
              rows: grade2NfRows,
              explanation: "Isolates academic results, which depend fully and jointly on the composite primary key student code + class syllabus index."
            }
          ]
        },
        threeNfDecomposition: {
          tables: [
            {
              id: "3nf_students_clean",
              name: "Students_Basic",
              attributes: ["StudentID", "StudentName", "MajorCode"],
              primaryKey: ["StudentID"],
              rows: finalStudentsRows,
              explanation: "StudentID determines Name and MajorCode. The transitive mapping of the Major title is detached."
            },
            {
              id: "3nf_majors",
              name: "Department_Majors",
              attributes: ["MajorCode", "MajorName"],
              primaryKey: ["MajorCode"],
              rows: finalMajorsRows,
              explanation: "Maps major shortcodes to their formal academic disciplines, preventing title repetition whenever students select identical paths."
            },
            {
              id: "3nf_courses_clean",
              name: "Courses_Basic",
              attributes: ["CourseID", "CourseTitle", "InstructorName"],
              primaryKey: ["CourseID"],
              rows: finalCoursesRows,
              explanation: "CourseID maps directly to Syllabus Title and designated Instructor, stripping away structural room variables."
            },
            {
              id: "3nf_instructors",
              name: "Instructor_Faculty",
              attributes: ["InstructorName", "InstructorRoom"],
              primaryKey: ["InstructorName"],
              rows: finalInstructorsRows,
              explanation: "Attaches instructors to their private office rooms, resolving the transitive CourseID → InstructorName → InstructorRoom defect."
            },
            {
              id: "3nf_grades",
              name: "Grades_Ledger",
              attributes: ["StudentID", "CourseID", "Grade"],
              primaryKey: ["StudentID", "CourseID"],
              rows: grade2NfRows,
              explanation: "A direct transfer from 2NF - this link table remains key-aligned and compliant since grades relate fully and solely to the composite key."
            }
          ]
        }
      };
    }
  },
  {
    id: "hospital_visits",
    name: "Hospital Patient Care tracker",
    description: "Log medical admissions where patients receive clinical care from various specialists. Decompose dependencies on medical codes and diagnostic definitions.",
    themeColor: "rose",
    unnormalizedAttributes: ["PatientID", "PatientName", "InsurancePlan", "AdmissionDates", "DiagnosisCodes", "DiagnosisDescs", "PhysicianIDs", "Physicians", "DepartmentHeads"],
    generateData: (seedValue: number) => {
      const rng = new SeededRandom(seedValue);

      // Generate 3 clinical patients
      const patientCount = 3;
      const insurancePlans = ["BlueShield Premium", "CrossCare Basic", "MediHealth Alliance", "StateCare Plus"];
      const patients = Array.from({ length: patientCount }, (_, i) => {
        return {
          id: `PAT-10${i+1}`,
          name: `${rng.choose(FIRST_NAMES)} ${rng.choose(LAST_NAMES)}`,
          insurance: rng.choose(insurancePlans)
        };
      });

      // Selection of clinical elements
      const diagnoses = rng.chooseMultiple(DIAGNOSES, 3);
      const doctors = rng.chooseMultiple(DOCTORS, 3);

      const visits = [];
      const unfRows: TableRow[] = [];

      for (let i = 0; i < patientCount; i++) {
        const patient = patients[i];
        
        // This patient had 2 physician consultations details
        const patientDocs = rng.chooseMultiple(doctors, 2);
        const patientDiags = rng.chooseMultiple(diagnoses, 2);
        const admissionDays = [`2026-06-0${i * 3 + rng.nextInt(1, 2)}`, `2026-06-1${i * 2 + rng.nextInt(3, 4)}`].slice(0, 2);

        visits.push({
          patient,
          doctors: patientDocs,
          diagnoses: patientDiags,
          dates: admissionDays
        });

        // UNF multi-valued strings
        unfRows.push({
          PatientID: patient.id,
          PatientName: patient.name,
          InsurancePlan: patient.insurance,
          AdmissionDates: admissionDays.join(", "),
          DiagnosisCodes: patientDiags.map(d => d.code).join(", "),
          DiagnosisDescs: patientDiags.map(d => d.desc).join(", "),
          PhysicianIDs: patientDocs.map(doc => doc.id).join(", "),
          Physicians: patientDocs.map(doc => doc.name).join(", "),
          DepartmentHeads: patientDocs.map(doc => `Head of ${doc.specialty}`).join(", ")
        });
      }

      const attributes = ["PatientID", "PatientName", "InsurancePlan", "PhysicianID", "PhysicianName", "Specialty", "DiagnosisCode", "DiagnosisDesc", "AdmissionDate", "DepartmentHead"];

      const fds: FunctionalDependency[] = [
        { id: "fd1", lhs: ["PatientID", "PhysicianID", "DiagnosisCode"], rhs: ["AdmissionDate"] },
        { id: "fd2", lhs: ["PatientID"], rhs: ["PatientName", "InsurancePlan"] },
        { id: "fd3", lhs: ["PhysicianID"], rhs: ["PhysicianName", "Specialty"] },
        { id: "fd5", lhs: ["Specialty"], rhs: ["DepartmentHead"] },
        { id: "fd4", lhs: ["DiagnosisCode"], rhs: ["DiagnosisDesc"] }
      ];

      const candidateKeys = [["PatientID", "PhysicianID", "DiagnosisCode"]];

      // 1NF: Atomic rows
      const oneNfRows: TableRow[] = [];
      visits.forEach(v => {
        v.doctors.forEach((doc, idx) => {
          const diag = v.diagnoses[idx % v.diagnoses.length];
          oneNfRows.push({
            PatientID: v.patient.id,
            PatientName: v.patient.name,
            InsurancePlan: v.patient.insurance,
            PhysicianID: doc.id,
            PhysicianName: doc.name,
            Specialty: doc.specialty,
            DiagnosisCode: diag.code,
            DiagnosisDesc: diag.desc,
            AdmissionDate: v.dates[idx % v.dates.length],
            DepartmentHead: `Dr. Chief of ${doc.specialty}`
          });
        });
      });

      // 2NF Tables: Solve Partial Dependencies on components of {PatientID, PhysicianID, DiagnosisCode}
      // T1 (Patients): PatientID -> PatientName, InsurancePlan
      const patient2NfRows = patients.map(p => ({
        PatientID: p.id,
        PatientName: p.name,
        InsurancePlan: p.insurance
      }));

      // T2 (Physicians): PhysicianID -> PhysicianName, Specialty, DepartmentHead
      const physician2NfRows = doctors.map(doc => ({
        PhysicianID: doc.id,
        PhysicianName: doc.name,
        Specialty: doc.specialty,
        DepartmentHead: `Dr. Chief of ${doc.specialty}`
      }));

      // T3 (Diagnoses): DiagnosisCode -> DiagnosisDesc
      const diagnosis2NfRows = diagnoses.map(d => ({
        DiagnosisCode: d.code,
        DiagnosisDesc: d.desc
      }));

      // T4 (Visits Ledger): PatientID, PhysicianID, DiagnosisCode -> AdmissionDate
      const ledger2NfRows: TableRow[] = [];
      visits.forEach(v => {
        v.doctors.forEach((doc, idx) => {
          const diag = v.diagnoses[idx % v.diagnoses.length];
          ledger2NfRows.push({
            PatientID: v.patient.id,
            PhysicianID: doc.id,
            DiagnosisCode: diag.code,
            AdmissionDate: v.dates[idx % v.dates.length]
          });
        });
      });

      // 3NF Tables: Solve Transistis dependencies
      // Only Physician 2NF contains transitive dependency: PhysicianID -> Specialty -> DepartmentHead. Let's slice this.
      const finalPhysiciansRows = doctors.map(doc => ({
        PhysicianID: doc.id,
        PhysicianName: doc.name,
        Specialty: doc.specialty
      }));

      const finalSpecialtiesRows = Array.from(new Set(doctors.map(d => d.specialty))).map(spec => ({
        Specialty: spec,
        DepartmentHead: `Dr. Chief of ${spec}`
      }));

      return {
        unfRows,
        attributes,
        fds,
        candidateKeys,
        oneNfDecomposition: {
          explanation: "In Hospital UNF loglists, clinician IDs, sickness codes, and visit schedules are embedded together inside multi-data strings. Flattening lists into discrete cell listings satisfies 1NF with the Composite Key {PatientID, PhysicianID, DiagnosisCode}.",
          primaryKey: ["PatientID", "PhysicianID", "DiagnosisCode"],
          rows: oneNfRows
        },
        twoNfDecomposition: {
          tables: [
            {
              id: "2nf_patients",
              name: "Patient_Identity",
              attributes: ["PatientID", "PatientName", "InsurancePlan"],
              primaryKey: ["PatientID"],
              rows: patient2NfRows,
              explanation: "Patient demographics relate strictly and solely to PatientID. Detaching them halts patient data duplication across various clinic consultations."
            },
            {
              id: "2nf_physicians",
              name: "Physicians_And_Staff",
              attributes: ["PhysicianID", "PhysicianName", "Specialty", "DepartmentHead"],
              primaryKey: ["PhysicianID"],
              rows: physician2NfRows,
              explanation: "Isolates medical practitioner labels. These relate strictly to PhysicianID rather than clinical consultation rows."
            },
            {
              id: "2nf_diagnoses",
              name: "Medical_Conditions",
              attributes: ["DiagnosisCode", "DiagnosisDesc"],
              primaryKey: ["DiagnosisCode"],
              rows: diagnosis2NfRows,
              explanation: "Medical codes map directly to their descriptors. Separates diagnosis records."
            },
            {
              id: "2nf_consult_ledger",
              name: "Visit_Consultations_Ledger",
              attributes: ["PatientID", "PhysicianID", "DiagnosisCode", "AdmissionDate"],
              primaryKey: ["PatientID", "PhysicianID", "DiagnosisCode"],
              rows: ledger2NfRows,
              explanation: "Preserves key link lines mapping patient ID to assigned physician and diagnosis code, storing calendar appointment coordinates."
            }
          ]
        },
        threeNfDecomposition: {
          tables: [
            {
              id: "3nf_patients",
              name: "Patients_Sanitized",
              attributes: ["PatientID", "PatientName", "InsurancePlan"],
              primaryKey: ["PatientID"],
              rows: patient2NfRows,
              explanation: "Unchanged since 2NF, PatientID directly determines Name and Insurance plan with zero transitive mappings."
            },
            {
              id: "3nf_physicians_clean",
              name: "Physicians_Clean",
              attributes: ["PhysicianID", "PhysicianName", "Specialty"],
              primaryKey: ["PhysicianID"],
              rows: finalPhysiciansRows,
              explanation: "Detaches the DepartmentHead attribute to isolate transitive relationships: PhysicianID → Specialty → DepartmentHead."
            },
            {
              id: "3nf_departments",
              name: "Medical_Departments",
              attributes: ["Specialty", "DepartmentHead"],
              primaryKey: ["Specialty"],
              rows: finalSpecialtiesRows,
              explanation: "Represents department divisions mapping clinical specialties to their active executive medical director."
            },
            {
              id: "3nf_diagnoses",
              name: "Diagnosis_Catalog",
              attributes: ["DiagnosisCode", "DiagnosisDesc"],
              primaryKey: ["DiagnosisCode"],
              rows: diagnosis2NfRows,
              explanation: "Unchanged from 2NF - maps disease codes flatly with zero transitive attributes."
            },
            {
              id: "3nf_consultations",
              name: "Consultation_Registries",
              attributes: ["PatientID", "PhysicianID", "DiagnosisCode", "AdmissionDate"],
              primaryKey: ["PatientID", "PhysicianID", "DiagnosisCode"],
              rows: ledger2NfRows,
              explanation: "Direct ledger mappings connecting core composites key pointers with appointment calendars. Stored flat and secure."
            }
          ]
        }
      };
    }
  }
];
