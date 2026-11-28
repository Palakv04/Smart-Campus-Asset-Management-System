import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import {
  Department,
  User,
  Asset,
  Assignment,
  MaintenanceTicket,
  Notice,
  DisplayScreen,
  Notification,
  SystemSettings,
  AssetHistory,
} from '../models/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '..', '.env') });

export async function seedDatabase({ force = false } = {}) {
  await connectDB(process.env.MONGO_URI);

  const userCount = await User.countDocuments();
  if (userCount > 0 && !force) {
    console.log(`Database already contains ${userCount} users. Skipping seed.`);
    return;
  }

  if (force) {
    console.log('Clearing existing collections...');
    await Promise.all([
      Department.deleteMany({}),
      User.deleteMany({}),
      Asset.deleteMany({}),
      Assignment.deleteMany({}),
      MaintenanceTicket.deleteMany({}),
      Notice.deleteMany({}),
      DisplayScreen.deleteMany({}),
      Notification.deleteMany({}),
      SystemSettings.deleteMany({}),
      AssetHistory.deleteMany({}),
    ]);
  }

  console.log('Seeding initial campus data...');
  const salt = await bcrypt.genSalt(10);
  const defaultPasswordHash = await bcrypt.hash('Admin@1234', salt);

  // 1. Departments
  const deptDocs = await Department.create([
    {
      code: 'CSE',
      name: 'Computer Science & Engineering',
      icon: 'computer',
      building: 'Block A',
      floor: '2nd Floor',
      description: 'AI, Systems, and Software Engineering labs.',
    },
    {
      code: 'IT',
      name: 'Information Technology',
      icon: 'dns',
      building: 'Block B',
      floor: '1st Floor',
      description: 'Cloud infrastructure and enterprise web systems.',
    },
    {
      code: 'ECE',
      name: 'Electronics & Communication',
      icon: 'memory',
      building: 'Block C',
      floor: '3rd Floor',
      description: 'Embedded systems, VLSI design, and instrumentation.',
    },
    {
      code: 'ME',
      name: 'Mechanical Engineering',
      icon: 'precision_manufacturing',
      building: 'Block D',
      floor: 'Ground Floor',
      description: 'Robotics, CAD/CAM, and thermal engineering.',
    },
    {
      code: 'ADMIN',
      name: 'Administrative Office',
      icon: 'domain',
      building: 'Admin Block',
      floor: 'Ground Floor',
      description: 'Central campus management and student affairs.',
    },
  ]);

  const [cseDept, itDept, eceDept, meDept, adminDept] = deptDocs;

  // 2. Users
  const userDocs = await User.create([
    {
      userCode: 'USR-1001',
      name: 'Super Admin',
      email: 'admin@smartcampus.edu',
      passwordHash: defaultPasswordHash,
      role: 'Super Admin',
      department: adminDept._id,
      phone: '+91 98450 11223',
      status: 'Active',
    },
    {
      userCode: 'USR-1042',
      name: 'Dr. Ananya Kulkarni',
      email: 'ananya.kulkarni@smartcampus.edu',
      passwordHash: defaultPasswordHash,
      role: 'Department Admin',
      department: cseDept._id,
      phone: '+91 98450 22334',
      status: 'Active',
    },
    {
      userCode: 'USR-1039',
      name: 'Prof. Vikram Nair',
      email: 'vikram.nair@smartcampus.edu',
      passwordHash: defaultPasswordHash,
      role: 'Department Admin',
      department: itDept._id,
      phone: '+91 98450 33445',
      status: 'Active',
    },
    {
      userCode: 'USR-1036',
      name: 'Dr. Neha Reddy',
      email: 'neha.reddy@smartcampus.edu',
      passwordHash: defaultPasswordHash,
      role: 'Faculty',
      department: eceDept._id,
      phone: '+91 98450 44556',
      status: 'Active',
    },
    {
      userCode: 'USR-1038',
      name: 'Prof. Sanjay Patil',
      email: 'sanjay.patil@smartcampus.edu',
      passwordHash: defaultPasswordHash,
      role: 'Faculty',
      department: meDept._id,
      phone: '+91 98450 55667',
      status: 'Active',
    },
    {
      userCode: 'USR-1040',
      name: 'Priya Sharma',
      email: 'priya.sharma23@smartcampus.edu',
      passwordHash: defaultPasswordHash,
      role: 'Student',
      department: cseDept._id,
      phone: '+91 98450 66778',
      status: 'Active',
    },
    {
      userCode: 'USR-1034',
      name: 'Sneha Gupta',
      email: 'sneha.gupta24@smartcampus.edu',
      passwordHash: defaultPasswordHash,
      role: 'Student',
      department: eceDept._id,
      phone: '+91 98450 77889',
      status: 'Active',
    },
  ]);

  const [superAdmin, ananya, vikram, neha, sanjay, priya, sneha] = userDocs;

  // Set HODs
  await Department.findByIdAndUpdate(cseDept._id, { hod: ananya._id });
  await Department.findByIdAndUpdate(itDept._id, { hod: vikram._id });
  await Department.findByIdAndUpdate(eceDept._id, { hod: neha._id });
  await Department.findByIdAndUpdate(meDept._id, { hod: sanjay._id });

  // 3. Assets
  const assetDocs = await Asset.create([
    {
      assetCode: 'AST-2041',
      name: 'Dell Latitude Laptop',
      category: 'Laptops',
      brand: 'Dell',
      model: 'Latitude 5440',
      serialNumber: 'SN-DL54-9012',
      department: cseDept._id,
      location: { building: 'Block A', floor: '3rd Floor', room: 'Lab 302' },
      status: 'Available',
      condition: 'New',
      purchaseDate: new Date('2025-08-14'),
      purchaseCost: 72500,
      warrantyExpiry: new Date('2028-08-14'),
      qrCodeData: 'AST-2041',
      description: '14-inch FHD workstation laptop with Intel Core i7, 16GB RAM.',
      createdBy: superAdmin._id,
    },
    {
      assetCode: 'AST-2040',
      name: 'HP LaserJet Printer',
      category: 'Printers',
      brand: 'HP',
      model: 'LaserJet Pro M404dn',
      serialNumber: 'SN-HPLJ-4418',
      department: adminDept._id,
      location: { building: 'Admin Block', floor: 'Ground Floor', room: 'Office 101' },
      status: 'Assigned',
      condition: 'Good',
      purchaseDate: new Date('2024-11-03'),
      purchaseCost: 28900,
      warrantyExpiry: new Date('2026-11-03'),
      qrCodeData: 'AST-2040',
      description: 'Duplex monochrome network laser printer.',
      createdBy: superAdmin._id,
    },
    {
      assetCode: 'AST-2039',
      name: 'Epson Projector',
      category: 'Projectors',
      brand: 'Epson',
      model: 'EB-X51',
      serialNumber: 'SN-EPX5-3309',
      department: eceDept._id,
      location: { building: 'Block C', floor: '2nd Floor', room: 'Seminar Hall 2' },
      status: 'Under Maintenance',
      condition: 'Fair',
      purchaseDate: new Date('2024-06-21'),
      purchaseCost: 44000,
      warrantyExpiry: new Date('2026-06-21'),
      qrCodeData: 'AST-2039',
      description: '3800-lumen XGA classroom projector.',
      createdBy: superAdmin._id,
    },
    {
      assetCode: 'AST-2038',
      name: 'Desktop Computer',
      category: 'Desktops',
      brand: 'HP',
      model: 'ProDesk 400 G9',
      serialNumber: 'SN-HPPD-7741',
      department: itDept._id,
      location: { building: 'Block B', floor: '1st Floor', room: 'Cloud Lab 104' },
      status: 'Assigned',
      condition: 'New',
      purchaseDate: new Date('2025-01-19'),
      purchaseCost: 58000,
      warrantyExpiry: new Date('2028-01-19'),
      qrCodeData: 'AST-2038',
      description: 'Tower workstation with dual-display support.',
      createdBy: superAdmin._id,
    },
    {
      assetCode: 'AST-2037',
      name: 'Network Switch',
      category: 'Networking',
      brand: 'Cisco',
      model: 'Catalyst 2960X',
      serialNumber: 'SN-CS29-1180',
      department: itDept._id,
      location: { building: 'Block B', floor: '1st Floor', room: 'Server Room B' },
      status: 'Available',
      condition: 'Good',
      purchaseDate: new Date('2024-03-10'),
      purchaseCost: 85000,
      warrantyExpiry: new Date('2027-03-10'),
      qrCodeData: 'AST-2037',
      description: '24-port Gigabit PoE+ managed switch.',
      createdBy: superAdmin._id,
    },
  ]);

  const [laptop, printer, projector, desktop, switchAsset] = assetDocs;

  // 4. Assignments
  await Assignment.create([
    {
      assignmentCode: 'ASN-501',
      asset: printer._id,
      assignedToUser: superAdmin._id,
      department: adminDept._id,
      assignType: 'Department',
      issuedBy: superAdmin._id,
      issueDate: new Date('2026-09-05'),
      expectedReturnDate: new Date('2027-03-31'),
      status: 'Active',
      purpose: 'Examination Cell Printing',
      notes: 'Installed in Admin Block 101.',
    },
    {
      assignmentCode: 'ASN-502',
      asset: desktop._id,
      assignedToUser: priya._id,
      department: itDept._id,
      assignType: 'Student',
      issuedBy: vikram._id,
      issueDate: new Date('2026-11-15'),
      expectedReturnDate: new Date('2026-12-15'),
      status: 'Active',
      purpose: 'Final Year Capstone Project',
      notes: 'Cloud Lab 104 workstation.',
    },
  ]);

  // 5. Maintenance Tickets
  await MaintenanceTicket.create([
    {
      ticketCode: 'MNT-412',
      asset: projector._id,
      department: eceDept._id,
      reportedBy: neha._id,
      issue: 'Lamp flickering during lectures',
      type: 'Corrective',
      priority: 'High',
      status: 'In Progress',
      reportedDate: new Date('2026-11-22'),
      scheduledDate: new Date('2026-11-26'),
      estimatedCost: 4500,
      notes: 'Replacement lamp ordered.',
    },
    {
      ticketCode: 'MNT-409',
      asset: switchAsset._id,
      department: itDept._id,
      reportedBy: vikram._id,
      issue: 'Port 14–16 PoE drop',
      type: 'Corrective',
      priority: 'Medium',
      status: 'Completed',
      reportedDate: new Date('2026-11-18'),
      completionDate: new Date('2026-11-19'),
      repairCost: 1200,
      notes: 'Firmware patched and PoE ports verified.',
    },
  ]);

  // 6. Notices
  const noticeDocs = await Notice.create([
    {
      noticeCode: 'NTC-101',
      title: 'End-Semester Examination Timetable — Dec 2026',
      description: 'Final theory and practical exam schedules are now live across all campus display boards.',
      category: 'Examination',
      audience: 'Students',
      department: null, // All Campus
      createdBy: superAdmin._id,
      publishDate: new Date('2026-11-20'),
      expiryDate: new Date('2026-12-25'),
      status: 'Published',
      priority: 'Urgent',
      pinned: true,
    },
    {
      noticeCode: 'NTC-102',
      title: 'TCS & Infosys Campus Placement Drive Registration',
      description: 'Eligible final-year CSE and IT students must complete portal registration before 5:00 PM.',
      category: 'Placement',
      audience: 'Students',
      department: cseDept._id,
      createdBy: ananya._id,
      publishDate: new Date('2026-11-21'),
      expiryDate: new Date('2026-12-05'),
      status: 'Published',
      priority: 'Important',
      pinned: true,
    },
    {
      noticeCode: 'NTC-103',
      title: 'Annual TechFest 2026 Project Expo Call',
      description: 'Student teams can submit hardware and software prototypes for the annual showcase.',
      category: 'Events',
      audience: 'All',
      department: null,
      createdBy: vikram._id,
      publishDate: new Date('2026-11-25'),
      expiryDate: new Date('2026-12-18'),
      status: 'Published',
      priority: 'Normal',
      pinned: false,
    },
  ]);

  // 7. Display Screens
  await DisplayScreen.create([
    {
      screenCode: 'SCR-001',
      name: 'Main Lobby Display',
      building: 'Main Academic Block',
      location: 'Ground Floor Lobby',
      department: adminDept._id,
      type: 'LED Wall',
      orientation: 'Landscape',
      resolution: '3840x2160 (4K)',
      status: 'Online',
      playlist: [
        { noticeId: noticeDocs[0]._id, durationSeconds: 15, order: 1 },
        { noticeId: noticeDocs[2]._id, durationSeconds: 12, order: 2 },
      ],
    },
    {
      screenCode: 'SCR-002',
      name: 'CS Dept Corridor Board',
      building: 'Block A',
      location: '2nd Floor Wing A',
      department: cseDept._id,
      type: 'Smart TV',
      orientation: 'Landscape',
      resolution: '1920x1080 (FHD)',
      status: 'Online',
      playlist: [
        { noticeId: noticeDocs[1]._id, durationSeconds: 15, order: 1 },
        { noticeId: noticeDocs[0]._id, durationSeconds: 12, order: 2 },
      ],
    },
  ]);

  // 8. Notifications
  await Notification.create([
    {
      title: 'Critical Maintenance Escalated: Epson Projector',
      message: 'Epson EB-X51 Projector (AST-2039) reported lamp power failure ahead of lectures.',
      category: 'Maintenance Updates',
      priority: 'High',
      recipientDepartment: eceDept._id,
      isRead: false,
      relatedRoute: '/maintenance',
    },
    {
      title: 'New Asset Registered: Dell Latitude Laptop',
      message: 'Asset AST-2041 added to CSE AI & ML Lab inventory.',
      category: 'Asset Alerts',
      priority: 'Low',
      recipientUser: superAdmin._id,
      isRead: true,
      relatedRoute: '/assets',
    },
  ]);

  // 9. System Settings
  await SystemSettings.findOneAndUpdate(
    { key: 'global' },
    {
      key: 'global',
      institutionName: 'Smart Campus Institute of Technology',
      timezone: 'IST',
      address: 'Sector 14, Knowledge Park, Bengaluru, Karnataka 560064',
      contactEmail: 'admin@smartcampus.edu',
      contactPhone: '+91 80 2845 9100',
      requireCoordinatorApproval: true,
      assetPrefix: 'AST-',
      updatedBy: superAdmin._id,
    },
    { upsert: true }
  );

  console.log('Seeding completed successfully!');
  console.log('Default credentials: admin@smartcampus.edu / Admin@1234');
}

if (process.argv[1] && process.argv[1].endsWith('seedDatabase.js')) {
  seedDatabase({ force: true })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
