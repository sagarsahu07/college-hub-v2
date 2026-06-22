/**
 * Seed script — populates the database with demo accounts and realistic
 * sample data for local development, so the app never looks empty after login.
 *
 * Usage:  npm run seed   (from the backend/ directory)
 *
 * Idempotent: checks for existing seeded data before inserting, so running
 * this multiple times will not create duplicates.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Resource = require('../models/Resource');
const { Subject, Notice, Assignment, Bookmark, Download } = require('../models/index');

const SEED_TAG = 'seed-v1'; // used to detect whether seeding already ran

// ── Demo accounts ────────────────────────────────────────────────────────────
const DEMO_USERS = [
  { name: 'SSTC Admin', email: 'admin@sstc.ac.in', password: 'Admin@123', role: 'admin', branch: 'CSE' },
  { name: 'Dr. Rakesh Verma', email: 'faculty@sstc.ac.in', password: 'Faculty@123', role: 'faculty', branch: 'CSE' },
  { name: 'Aditya Sharma', email: 'student@sstc.ac.in', password: 'Student@123', role: 'student', branch: 'CSE', semester: 4 },
];

// Extra faculty (one per branch, so every branch's resources have a real
// uploader) and extra students across a spread of branches/semesters, so
// engagement data (likes/bookmarks/downloads) has more than one real actor
// behind it and isn't all attributed to a single account.
const EXTRA_USERS = [
  { name: 'Dr. Sunita Rao', email: 'sunita.rao@sstc.ac.in', password: 'Faculty@123', role: 'faculty', branch: 'ECE' },
  { name: 'Prof. Anil Kumar', email: 'anil.kumar@sstc.ac.in', password: 'Faculty@123', role: 'faculty', branch: 'ME' },
  { name: 'Dr. Meena Joshi', email: 'meena.joshi@sstc.ac.in', password: 'Faculty@123', role: 'faculty', branch: 'Civil' },
  { name: 'Prof. Vikram Singh', email: 'vikram.singh@sstc.ac.in', password: 'Faculty@123', role: 'faculty', branch: 'EEE' },
  { name: 'Dr. Neha Gupta', email: 'neha.gupta@sstc.ac.in', password: 'Faculty@123', role: 'faculty', branch: 'MBA' },
  { name: 'Prof. Sanjay Mishra', email: 'sanjay.mishra@sstc.ac.in', password: 'Faculty@123', role: 'faculty', branch: 'MCA' },
  { name: 'Priya Singh', email: 'priya.singh@sstc.ac.in', password: 'Student@123', role: 'student', branch: 'CSE', semester: 6 },
  { name: 'Mohit Patel', email: 'mohit.patel@sstc.ac.in', password: 'Student@123', role: 'student', branch: 'ECE', semester: 3 },
  { name: 'Kavya Reddy', email: 'kavya.reddy@sstc.ac.in', password: 'Student@123', role: 'student', branch: 'ME', semester: 5 },
  { name: 'Rohit Verma', email: 'rohit.verma@sstc.ac.in', password: 'Student@123', role: 'student', branch: 'Civil', semester: 2 },
  { name: 'Ananya Iyer', email: 'ananya.iyer@sstc.ac.in', password: 'Student@123', role: 'student', branch: 'MCA', semester: 1 },
];

// ── Subjects, semester-wise, per branch (standard AICTE/CSVTU-pattern engineering curriculum) ──
// Branch values are constrained to the existing schema enum
// ['CSE','ECE','ME','Civil','EEE','IT','MBA','MCA','Other'] — CSE specializations
// like AI/ML, Data Science, and Cyber Security are represented via subject/resource
// naming within the CSE branch (see semesters 6–7 below) rather than as separate
// branch values, since the schema has no such enum and adding one would be a
// schema change beyond what's necessary here.
const SUBJECTS_BY_BRANCH = {
  CSE: {
    1: [
      { name: 'Engineering Mathematics I', code: 'CSMA101' },
      { name: 'Engineering Physics', code: 'CSPH101' },
      { name: 'Basic Electrical Engineering', code: 'CSEE101' },
      { name: 'Engineering Graphics', code: 'CSME101' },
    ],
    2: [
      { name: 'Engineering Mathematics II', code: 'CSMA102' },
      { name: 'Engineering Chemistry', code: 'CSCH102' },
      { name: 'Programming for Problem Solving (C)', code: 'CS102' },
      { name: 'Basic Electronics Engineering', code: 'CSEC102' },
    ],
    3: [
      { name: 'Engineering Mathematics III', code: 'CS201M' },
      { name: 'Data Structures', code: 'CS201' },
      { name: 'Digital Logic Design', code: 'CS202' },
      { name: 'Object Oriented Programming using Java', code: 'CS203' },
    ],
    4: [
      { name: 'Database Management Systems', code: 'CS204' },
      { name: 'Operating Systems', code: 'CS205' },
      { name: 'Computer Organization & Architecture', code: 'CS206' },
      { name: 'Discrete Mathematics', code: 'CS207M' },
    ],
    5: [
      { name: 'Computer Networks', code: 'CS301' },
      { name: 'Theory of Computation', code: 'CS302' },
      { name: 'Software Engineering', code: 'CS303' },
      { name: 'Design & Analysis of Algorithms', code: 'CS304' },
    ],
    6: [
      { name: 'Compiler Design', code: 'CS305' },
      { name: 'Artificial Intelligence', code: 'CS306' },
      { name: 'Web Technology', code: 'CS307' },
      { name: 'Machine Learning', code: 'CS308' },
    ],
    7: [
      { name: 'Cloud Computing', code: 'CS401' },
      { name: 'Cyber Security', code: 'CS402' },
      { name: 'Big Data Analytics', code: 'CS403' },
      { name: 'Internet of Things', code: 'CS404' },
    ],
    8: [
      { name: 'Distributed Systems', code: 'CS405' },
      { name: 'Project Management', code: 'CS406' },
      { name: 'Elective: Blockchain Technology', code: 'CS407' },
    ],
  },
  ECE: {
    1: [
      { name: 'Engineering Mathematics I', code: 'ECMA101' },
      { name: 'Engineering Physics', code: 'ECPH101' },
      { name: 'Basic Electrical Engineering', code: 'ECEE101' },
    ],
    2: [
      { name: 'Engineering Mathematics II', code: 'ECMA102' },
      { name: 'Basic Electronics Engineering', code: 'EC102' },
      { name: 'Programming for Problem Solving (C)', code: 'ECCS102' },
    ],
    3: [
      { name: 'Electronic Devices & Circuits', code: 'EC201' },
      { name: 'Network Analysis & Synthesis', code: 'EC202' },
      { name: 'Digital Electronics', code: 'EC203' },
    ],
    4: [
      { name: 'Signals & Systems', code: 'EC204' },
      { name: 'Analog Electronics', code: 'EC205' },
      { name: 'Electromagnetic Field Theory', code: 'EC206' },
    ],
    5: [
      { name: 'Communication Systems', code: 'EC301' },
      { name: 'Microprocessors & Microcontrollers', code: 'EC302' },
      { name: 'Control Systems', code: 'EC303' },
    ],
    6: [
      { name: 'Digital Signal Processing', code: 'EC304' },
      { name: 'VLSI Design', code: 'EC305' },
      { name: 'Antenna & Wave Propagation', code: 'EC306' },
    ],
    7: [
      { name: 'Wireless & Mobile Communication', code: 'EC401' },
      { name: 'Optical Fiber Communication', code: 'EC402' },
      { name: 'Embedded Systems', code: 'EC403' },
    ],
    8: [
      { name: 'Satellite Communication', code: 'EC404' },
      { name: 'Project Management', code: 'EC405' },
    ],
  },
  ME: {
    1: [
      { name: 'Engineering Mathematics I', code: 'MEMA101' },
      { name: 'Engineering Physics', code: 'MEPH101' },
      { name: 'Engineering Graphics', code: 'ME101' },
    ],
    2: [
      { name: 'Engineering Mathematics II', code: 'MEMA102' },
      { name: 'Engineering Mechanics', code: 'ME102' },
      { name: 'Workshop Technology', code: 'ME103' },
    ],
    3: [
      { name: 'Thermodynamics', code: 'ME201' },
      { name: 'Strength of Materials', code: 'ME202' },
      { name: 'Manufacturing Processes', code: 'ME203' },
    ],
    4: [
      { name: 'Fluid Mechanics', code: 'ME204' },
      { name: 'Theory of Machines', code: 'ME205' },
      { name: 'Material Science', code: 'ME206' },
    ],
    5: [
      { name: 'Heat & Mass Transfer', code: 'ME301' },
      { name: 'Machine Design', code: 'ME302' },
      { name: 'Dynamics of Machinery', code: 'ME303' },
    ],
    6: [
      { name: 'Production Technology', code: 'ME304' },
      { name: 'Refrigeration & Air Conditioning', code: 'ME305' },
      { name: 'CAD/CAM', code: 'ME306' },
    ],
    7: [
      { name: 'Automobile Engineering', code: 'ME401' },
      { name: 'Industrial Engineering', code: 'ME402' },
      { name: 'Power Plant Engineering', code: 'ME403' },
    ],
    8: [
      { name: 'Robotics & Automation', code: 'ME404' },
      { name: 'Project Management', code: 'ME405' },
    ],
  },
  Civil: {
    1: [
      { name: 'Engineering Mathematics I', code: 'CEMA101' },
      { name: 'Engineering Physics', code: 'CEPH101' },
      { name: 'Engineering Graphics', code: 'CE101' },
    ],
    2: [
      { name: 'Engineering Mathematics II', code: 'CEMA102' },
      { name: 'Engineering Mechanics', code: 'CE102' },
      { name: 'Building Materials & Construction', code: 'CE103' },
    ],
    3: [
      { name: 'Strength of Materials', code: 'CE201' },
      { name: 'Surveying', code: 'CE202' },
      { name: 'Fluid Mechanics', code: 'CE203' },
    ],
    4: [
      { name: 'Structural Analysis', code: 'CE204' },
      { name: 'Concrete Technology', code: 'CE205' },
      { name: 'Geotechnical Engineering', code: 'CE206' },
    ],
    5: [
      { name: 'Design of Concrete Structures', code: 'CE301' },
      { name: 'Transportation Engineering', code: 'CE302' },
      { name: 'Environmental Engineering', code: 'CE303' },
    ],
    6: [
      { name: 'Design of Steel Structures', code: 'CE304' },
      { name: 'Hydrology & Water Resources', code: 'CE305' },
      { name: 'Foundation Engineering', code: 'CE306' },
    ],
    7: [
      { name: 'Estimation & Costing', code: 'CE401' },
      { name: 'Earthquake Engineering', code: 'CE402' },
    ],
    8: [
      { name: 'Construction Management', code: 'CE403' },
      { name: 'Project Management', code: 'CE404' },
    ],
  },
  EEE: {
    1: [
      { name: 'Engineering Mathematics I', code: 'EEMA101' },
      { name: 'Engineering Physics', code: 'EEPH101' },
      { name: 'Basic Electrical Engineering', code: 'EE101B' },
    ],
    2: [
      { name: 'Engineering Mathematics II', code: 'EEMA102' },
      { name: 'Basic Electronics Engineering', code: 'EE102' },
      { name: 'Programming for Problem Solving (C)', code: 'EECS102' },
    ],
    3: [
      { name: 'Electrical Circuit Analysis', code: 'EE201' },
      { name: 'Electrical Machines I', code: 'EE202' },
      { name: 'Electronic Devices & Circuits', code: 'EE203' },
    ],
    4: [
      { name: 'Electrical Machines II', code: 'EE204' },
      { name: 'Power Systems I', code: 'EE205' },
      { name: 'Control Systems', code: 'EE206' },
    ],
    5: [
      { name: 'Power Systems II', code: 'EE301' },
      { name: 'Power Electronics', code: 'EE302' },
      { name: 'Microprocessors & Microcontrollers', code: 'EE303' },
    ],
    6: [
      { name: 'Switchgear & Protection', code: 'EE304' },
      { name: 'Electrical Drives', code: 'EE305' },
      { name: 'Renewable Energy Systems', code: 'EE306' },
    ],
    7: [
      { name: 'Power System Operation & Control', code: 'EE401' },
      { name: 'High Voltage Engineering', code: 'EE402' },
    ],
    8: [
      { name: 'Smart Grid Technology', code: 'EE403' },
      { name: 'Project Management', code: 'EE404' },
    ],
  },
  MBA: {
    1: [
      { name: 'Principles of Management', code: 'MB101' },
      { name: 'Managerial Economics', code: 'MB102' },
      { name: 'Financial Accounting', code: 'MB103' },
    ],
    2: [
      { name: 'Organizational Behaviour', code: 'MB104' },
      { name: 'Business Statistics', code: 'MB105' },
      { name: 'Marketing Management', code: 'MB106' },
    ],
    3: [
      { name: 'Human Resource Management', code: 'MB201' },
      { name: 'Financial Management', code: 'MB202' },
      { name: 'Operations Management', code: 'MB203' },
    ],
    4: [
      { name: 'Strategic Management', code: 'MB204' },
      { name: 'Business Research Methods', code: 'MB205' },
      { name: 'Entrepreneurship Development', code: 'MB206' },
    ],
  },
  MCA: {
    1: [
      { name: 'Programming for Problem Solving (C)', code: 'MC101' },
      { name: 'Discrete Mathematics', code: 'MC102' },
      { name: 'Computer Organization & Architecture', code: 'MC103' },
    ],
    2: [
      { name: 'Data Structures', code: 'MC104' },
      { name: 'Database Management Systems', code: 'MC105' },
      { name: 'Object Oriented Programming using Java', code: 'MC106' },
    ],
    3: [
      { name: 'Operating Systems', code: 'MC201' },
      { name: 'Computer Networks', code: 'MC202' },
      { name: 'Software Engineering', code: 'MC203' },
    ],
    4: [
      { name: 'Web Technology', code: 'MC204' },
      { name: 'Theory of Computation', code: 'MC205' },
      { name: 'Machine Learning', code: 'MC206' },
    ],
  },
};

// A real, stable sample PDF (Mozilla's PDF.js reference test document) so the
// "Download" button actually opens a genuine file during a demo, instead of a
// broken/placeholder link.
const SAMPLE_PDF_URL = 'https://raw.githubusercontent.com/mozilla/pdf.js/master/web/compressed.tracemonkey-pldi-09.pdf';

function randomPastDate(maxDaysAgo) {
  const days = Math.floor(Math.random() * maxDaysAgo);
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

async function run() {
  await mongoose.connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });
  console.log('✅ MongoDB connected for seeding');

  // ── Idempotency check ──────────────────────────────────────────────────────
  const existingAdmin = await User.findOne({ email: DEMO_USERS[0].email });
  if (existingAdmin && existingAdmin.bio === SEED_TAG) {
    console.log('⚠️  Seed data already present (admin@sstc.ac.in found with seed tag). Skipping insertion.');
    console.log('   Delete the demo users from the database first if you want to re-seed.');
    await mongoose.disconnect();
    return;
  }

  // ── Users ──────────────────────────────────────────────────────────────────
  console.log('Creating demo accounts...');
  const byEmail = {};
  for (const u of [...DEMO_USERS, ...EXTRA_USERS]) {
    let doc = await User.findOne({ email: u.email });
    if (!doc) {
      doc = await User.create({ ...u, bio: SEED_TAG, isActive: true });
      console.log(`  + ${u.role.padEnd(8)} ${u.branch.padEnd(6)} ${u.email}`);
    } else {
      console.log(`  = ${u.role.padEnd(8)} ${u.branch.padEnd(6)} ${u.email} (already exists, reusing)`);
    }
    byEmail[u.email] = doc;
  }
  const admin = byEmail['admin@sstc.ac.in'];

  // Faculty pool per branch — each branch gets at least one real uploader.
  const facultyByBranch = {
    CSE: [byEmail['faculty@sstc.ac.in']],
    ECE: [byEmail['sunita.rao@sstc.ac.in']],
    ME: [byEmail['anil.kumar@sstc.ac.in']],
    Civil: [byEmail['meena.joshi@sstc.ac.in']],
    EEE: [byEmail['vikram.singh@sstc.ac.in']],
    MBA: [byEmail['neha.gupta@sstc.ac.in']],
    MCA: [byEmail['sanjay.mishra@sstc.ac.in']],
  };
  // All students across all branches — used for likes/bookmarks/download history,
  // which aren't branch-restricted in the schema (any logged-in user can
  // like/bookmark/download any approved resource).
  const students = [
    byEmail['student@sstc.ac.in'], byEmail['priya.singh@sstc.ac.in'], byEmail['mohit.patel@sstc.ac.in'],
    byEmail['kavya.reddy@sstc.ac.in'], byEmail['rohit.verma@sstc.ac.in'], byEmail['ananya.iyer@sstc.ac.in'],
  ];

  // ── Subjects ───────────────────────────────────────────────────────────────
  console.log('Creating subjects...');
  // subjectDocs[branch][semester] -> [subject docs]
  const subjectDocs = {};
  for (const [branch, semesters] of Object.entries(SUBJECTS_BY_BRANCH)) {
    subjectDocs[branch] = {};
    for (const [sem, subs] of Object.entries(semesters)) {
      subjectDocs[branch][sem] = [];
      for (const s of subs) {
        let doc = await Subject.findOne({ code: s.code, branch });
        if (!doc) {
          doc = await Subject.create({
            name: s.name, code: s.code, branch, semester: Number(sem),
            description: `${s.name} — Semester ${sem}, ${branch}`,
          });
        }
        subjectDocs[branch][sem].push(doc);
      }
    }
  }
  const branchesUsed = Object.keys(SUBJECTS_BY_BRANCH);
  const totalSubjects = branchesUsed.reduce((sum, b) => sum + Object.values(subjectDocs[b]).flat().length, 0);
  console.log(`  ${totalSubjects} subjects across ${branchesUsed.length} branches (${branchesUsed.join(', ')})`);

  // ── Resources: Notes (15–20), PYQs (10) ─────────────────────────────────────
  // All uploadedBy faculty only, per requirement — students never own resources.
  // Spread across every branch in SUBJECTS_BY_BRANCH so the data is genuinely
  // multi-branch, not just multi-semester within one branch.
  console.log('Creating resources (notes, PYQs)...');
  const resourceDocs = [];

  // Build a flat list of (branch, semester, subject) combinations to cycle through
  const branchSemSubject = [];
  for (const branch of branchesUsed) {
    for (const sem of Object.keys(subjectDocs[branch])) {
      for (const subj of subjectDocs[branch][sem]) {
        branchSemSubject.push({ branch, sem, subj });
      }
    }
  }

  // 20 Notes spread across every branch/semester/subject combination
  for (let i = 0; i < 20; i++) {
    const { branch, sem, subj } = branchSemSubject[i % branchSemSubject.length];
    const facultyPool = facultyByBranch[branch];
    const uploader = facultyPool[i % facultyPool.length];
    const title = `${subj.name} — Unit ${(Math.floor(i / branchSemSubject.length) % 5) + 1} Notes`;
    const existing = await Resource.findOne({ title, type: 'notes', subject: subj._id });
    if (existing) { resourceDocs.push(existing); continue; }
    const doc = await Resource.create({
      title,
      description: `Comprehensive unit notes covering key topics in ${subj.name}, prepared for semester ${sem} students.`,
      type: 'notes',
      subject: subj._id,
      branch,
      semester: Number(sem),
      fileUrl: SAMPLE_PDF_URL,
      fileType: 'pdf',
      fileSize: 500000 + Math.floor(Math.random() * 2000000),
      uploadedBy: uploader._id,
      status: 'approved',
      approvedBy: admin._id,
      approvedAt: randomPastDate(60),
      downloadCount: Math.floor(Math.random() * 250) + 10,
      viewCount: Math.floor(Math.random() * 500) + 30,
      tags: [subj.code.toLowerCase(), 'notes', `sem${sem}`],
      createdAt: randomPastDate(90),
    });
    resourceDocs.push(doc);
  }

  // 10 PYQs
  for (let i = 0; i < 10; i++) {
    const { branch, sem, subj } = branchSemSubject[(i * 3) % branchSemSubject.length];
    const facultyPool = facultyByBranch[branch];
    const uploader = facultyPool[i % facultyPool.length];
    const year = 2023 + (i % 3);
    const examType = i % 2 === 0 ? 'end-term' : 'mid-term';
    const title = `${subj.name} — ${examType === 'end-term' ? 'End Term' : 'Mid Term'} ${year}`;
    const existing = await Resource.findOne({ title, type: 'pyq', subject: subj._id });
    if (existing) { resourceDocs.push(existing); continue; }
    const doc = await Resource.create({
      title,
      description: `Previous year question paper for ${subj.name}, ${examType.replace('-', ' ')} examination ${year}.`,
      type: 'pyq',
      subject: subj._id,
      branch,
      semester: Number(sem),
      fileUrl: SAMPLE_PDF_URL,
      fileType: 'pdf',
      fileSize: 200000 + Math.floor(Math.random() * 800000),
      uploadedBy: uploader._id,
      status: 'approved',
      approvedBy: admin._id,
      approvedAt: randomPastDate(60),
      downloadCount: Math.floor(Math.random() * 300) + 20,
      viewCount: Math.floor(Math.random() * 600) + 40,
      year,
      examType,
      tags: [subj.code.toLowerCase(), 'pyq', String(year)],
      createdAt: randomPastDate(120),
    });
    resourceDocs.push(doc);
  }

  // ── Assignments (separate Assignment collection, 8 total) ──────────────────
  console.log('Creating assignments...');
  const assignmentDocs = [];
  for (let i = 0; i < 8; i++) {
    const { branch, sem, subj } = branchSemSubject[(i * 5) % branchSemSubject.length];
    const facultyPool = facultyByBranch[branch];
    const poster = facultyPool[i % facultyPool.length];
    const title = `${subj.name} — Assignment ${(i % 3) + 1}`;
    let doc = await Assignment.findOne({ title, subject: subj._id });
    if (!doc) {
      const dueInFuture = i % 3 !== 0; // mix of upcoming and past-due
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + (dueInFuture ? 7 + i : -(5 + i)));
      doc = await Assignment.create({
        title,
        description: `Solve and submit the assigned problem set for ${subj.name}. Refer to the unit notes for guidance.`,
        subject: subj._id,
        branch,
        semester: Number(sem),
        fileUrl: SAMPLE_PDF_URL,
        postedBy: poster._id,
        dueDate,
        maxMarks: 10,
        isActive: true,
      });
    }
    assignmentDocs.push(doc);
  }
  console.log(`  ${assignmentDocs.length} assignments created`);

  // ── Notices (5 general + 3 tagged as events) ────────────────────────────────
  console.log('Creating notices and events...');
  const NOTICE_DATA = [
    { title: 'Mid-Semester Examination Schedule Released', message: 'The mid-semester examination timetable for all branches has been published. Please check the exam cell notice board.', category: 'exam', priority: 'high' },
    { title: 'Library Timings Extended During Exams', message: 'The central library will remain open until 10 PM during the examination period.', category: 'general', priority: 'medium' },
    { title: 'Fee Payment Deadline Reminder', message: 'Students are reminded to clear pending semester fees before the due date to avoid late charges.', category: 'urgent', priority: 'high' },
    { title: 'Winter Break Schedule', message: 'The institute will remain closed for winter break. Classes resume as per the academic calendar.', category: 'holiday', priority: 'low' },
    { title: 'Semester Results Declared', message: 'Results for the previous semester have been declared and are available on the student portal.', category: 'result', priority: 'high' },
  ];
  const EVENT_DATA = [
    { title: 'Annual Technical Fest — Innovate 2026', message: 'Join us for SSTC\'s annual technical festival featuring coding competitions, robotics, and project exhibitions.', category: 'event', priority: 'medium' },
    { title: 'Industry Expert Talk: AI & Machine Learning', message: 'A guest lecture by an industry expert on emerging trends in AI and Machine Learning. Open to all CSE students.', category: 'event', priority: 'medium' },
    { title: 'Inter-College Sports Meet', message: 'Annual inter-college sports meet registrations are now open. Contact the sports department for details.', category: 'event', priority: 'low' },
  ];

  let noticeCount = 0;
  const allFaculty = Object.values(facultyByBranch).flat();
  for (const n of [...NOTICE_DATA, ...EVENT_DATA]) {
    const existing = await Notice.findOne({ title: n.title });
    if (existing) continue;
    await Notice.create({
      ...n,
      targetBranch: 'ALL',
      postedBy: (n.category === 'exam' || n.category === 'result' ? admin : allFaculty[noticeCount % allFaculty.length])._id,
      isActive: true,
      createdAt: randomPastDate(45),
    });
    noticeCount++;
  }
  console.log(`  ${noticeCount} notices/events created (${EVENT_DATA.length} tagged as category: 'event')`);

  // ── Engagement: downloads, likes, bookmarks tied to real seeded students ───
  console.log('Creating realistic engagement (likes, bookmarks, download history)...');
  let likeCount = 0, bookmarkCount = 0, downloadLogCount = 0;

  for (let i = 0; i < resourceDocs.length; i++) {
    const resource = resourceDocs[i];
    // Each resource gets liked by 0-3 of the seeded students
    const likers = students.filter(() => Math.random() > 0.5);
    if (likers.length > 0) {
      await Resource.updateOne({ _id: resource._id }, { $addToSet: { likes: { $each: likers.map(s => s._id) } } });
      likeCount += likers.length;
    }
    // Every other resource gets bookmarked by one of the students
    if (i % 2 === 0) {
      const bookmarker = students[i % students.length];
      const existingBookmark = await Bookmark.findOne({ user: bookmarker._id, resource: resource._id });
      if (!existingBookmark) {
        await Bookmark.create({ user: bookmarker._id, resource: resource._id, createdAt: randomPastDate(30) });
        bookmarkCount++;
      }
    }
    // Log a download from one student for most resources, so "Recent Downloads" isn't empty
    if (i % 3 !== 0) {
      const downloader = students[(i + 1) % students.length];
      const existingDownload = await Download.findOne({ user: downloader._id, resource: resource._id });
      if (!existingDownload) {
        await Download.create({ user: downloader._id, resource: resource._id, createdAt: randomPastDate(20) });
        downloadLogCount++;
      }
    }
  }
  console.log(`  ${likeCount} likes, ${bookmarkCount} bookmarks, ${downloadLogCount} download-history entries`);

  console.log('\n✅ Seeding complete.\n');
  console.log('Demo accounts:');
  console.log(`  Admin    | admin@sstc.ac.in    | Admin@123`);
  console.log(`  Faculty  | faculty@sstc.ac.in  | Faculty@123`);
  console.log(`  Student  | student@sstc.ac.in  | Student@123`);

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('❌ Seeding failed:', err);
  process.exit(1);
});
