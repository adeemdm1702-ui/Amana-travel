import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ClipboardList,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FlaskConical,
  Lock,
  LogOut,
  Plus,
  Printer,
  RotateCcw,
  Settings,
  Shield,
  Star,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import * as XLSX from 'xlsx';
import {
  BOOKING_TYPE_LABELS,
  DEFAULT_AGENCY_SETTINGS,
  DESTINATION_IMAGE_LIBRARY,
  formatDzd,
  INITIAL_PROGRAMS,
  OFFER_CATEGORY_META,
  OFFER_STATUS_META,
  ROLE_LABELS,
  STATUS_META,
} from '../data/seedData';
import {
  clearDemoSandbox,
  createInitialDemoSandbox,
  DEMO_ADMIN_EMAIL,
  DEMO_ADMIN_PASS,
  loadDemoSandbox,
  saveDemoSandbox,
  type DemoSandboxState,
} from '../data/demoAdminData';
import {
  BOOTSTRAPPED_DIRECTOR_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { sanitizeId } from '../lib/imageUtils';
import type {
  AgencySettings,
  AuditLog,
  Booking,
  BookingStatus,
  FinancialTransaction,
  PaymentReceipt,
  ProgramCategory,
  ProgramStatus,
  Review,
  StaffMember,
  StaffRole,
  TravelProgram,
} from '../types';
import { AgencyMap } from './AgencyMap';
import { BrandMark } from './BrandMark';
import { OfferEditorModal } from './OfferEditorModal';

interface AdminDashboardProps {
  user: User | null;
  authReady: boolean;
  staffRole: StaffRole | null;
  staffName: string;
  settings: AgencySettings;
  programs: TravelProgram[];
  onSignIn: () => Promise<User | null>;
  onSignOut: () => Promise<void>;
  onPrintVoucher: (booking: Booking) => void;
  onRefreshPublic: () => void;
  onClose: () => void;
}

type AdminTab =
  | 'overview'
  | 'bookings'
  | 'programs'
  | 'customers'
  | 'finance'
  | 'reviews'
  | 'staff'
  | 'settings';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  authReady,
  staffRole,
  staffName,
  settings,
  programs,
  onSignIn,
  onSignOut,
  onPrintVoucher,
  onRefreshPublic,
  onClose,
}) => {
  const [isDemoMode, setIsDemoMode] = useState(false);
  const demoStateRef = useRef<DemoSandboxState | null>(null);
  const [demoReceipts, setDemoReceipts] = useState<Record<string, PaymentReceipt[]>>({});
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [demoEntering, setDemoEntering] = useState(false);

  const effectiveRole: StaffRole | null = isDemoMode ? 'director' : staffRole;
  const isDirector = effectiveRole === 'director';
  const isFinance = effectiveRole === 'director' || effectiveRole === 'finance';
  const isBookingsStaff = effectiveRole === 'director' || effectiveRole === 'bookings';
  const isReception = effectiveRole === 'director' || effectiveRole === 'reception';

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [period, setPeriod] = useState<'all' | 'today' | 'week' | 'month' | 'year'>('all');
  const [toast, setToast] = useState('');

  // Live collections
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
  const [allReviews, setAllReviews] = useState<Review[]>([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [allPrograms, setAllPrograms] = useState<TravelProgram[]>(programs);

  // Filters & modals
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [inspectBooking, setInspectBooking] = useState<Booking | null>(null);
  const [inspectReceipts, setInspectReceipts] = useState<PaymentReceipt[]>([]);
  const [approveAmount, setApproveAmount] = useState(0);
  const [adminNoteInput, setAdminNoteInput] = useState('');

  // Program / Offers editor & filters state
  const [editingProg, setEditingProg] = useState<Partial<TravelProgram> | null>(null);
  const [offerSearch, setOfferSearch] = useState('');
  const [offerCategoryFilter, setOfferCategoryFilter] = useState<string>('ALL');
  const [offerStatusFilter, setOfferStatusFilter] = useState<string>('ALL');

  // Finance form
  const [txType, setTxType] = useState<'income' | 'expense' | 'payment'>('income');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState('مداخيل رحلات');
  const [txDesc, setTxDesc] = useState('');
  const [txMethod, setTxMethod] = useState<'cash' | 'ccp' | 'baridimob' | 'bank' | 'other'>('cash');
  const [txBookingNumber, setTxBookingNumber] = useState('');
  const [txDate, setTxDate] = useState(new Date().toISOString().slice(0, 10));

  // Staff invite form
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<StaffRole>('bookings');

  // Settings draft
  const [draftSettings, setDraftSettings] = useState<AgencySettings>(settings);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    if (!isDemoMode) {
      setDraftSettings(settings);
    }
  }, [settings, isDemoMode]);

  useEffect(() => {
    if (user && staffRole && isDemoMode) {
      clearDemoSandbox();
      demoStateRef.current = null;
      setIsDemoMode(false);
    }
  }, [user, staffRole, isDemoMode]);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const applyDemoState = (next: DemoSandboxState) => {
    demoStateRef.current = next;
    setBookings(next.bookings);
    setAllPrograms(next.programs);
    setTransactions(next.transactions);
    setAllReviews(next.reviews);
    setStaffList(next.staff);
    setAuditLogs(next.auditLogs);
    setDemoReceipts(next.receipts);
    setDraftSettings(next.settings);
    saveDemoSandbox(next);
  };

  const updateDemoState = (updater: (prev: DemoSandboxState) => DemoSandboxState) => {
    const base = demoStateRef.current ?? loadDemoSandbox();
    const next = updater(base);
    applyDemoState(next);
  };

  const enterDemoMode = () => {
    const sandbox = loadDemoSandbox();
    applyDemoState(sandbox);
    setIsDemoMode(true);
    setActiveTab('overview');
    setSearchQuery('');
    setStatusFilter('ALL');
    setInspectBooking(null);
    setInspectReceipts([]);
    setEditingProg(null);
    setLoginError('');
    setDemoEntering(false);
    showNotice('تم فتح لوحة الإدارة في الوضع التجريبي المعزول ببيانات وهمية.');
  };

  const handleDemoAutoLogin = () => {
    setLoginError('');
    setLoginEmail(DEMO_ADMIN_EMAIL);
    setLoginPassword(DEMO_ADMIN_PASS);
    setDemoEntering(true);
    window.setTimeout(() => {
      enterDemoMode();
    }, 320);
  };

  const handleManualDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const emailClean = loginEmail.trim().toLowerCase();
    if (emailClean === DEMO_ADMIN_EMAIL && loginPassword === DEMO_ADMIN_PASS) {
      setDemoEntering(true);
      window.setTimeout(() => {
        enterDemoMode();
      }, 220);
      return;
    }
    setLoginError(
      'بيانات الحساب التجريبي غير صحيحة. يمكنك الضغط على زر «الدخول التجريبي (Demo Access)» أو تسجيل الدخول بحساب Google المصرّح للمالك.'
    );
  };

  const handleResetDemoData = () => {
    const fresh = createInitialDemoSandbox();
    applyDemoState(fresh);
    setInspectBooking(null);
    setInspectReceipts([]);
    setEditingProg(null);
    showNotice('تمت إعادة ضبط البيانات التجريبية إلى حالتها الافتراضية.');
  };

  const handleExitDemo = () => {
    clearDemoSandbox();
    demoStateRef.current = null;
    setIsDemoMode(false);
    setBookings([]);
    setTransactions([]);
    setAllReviews([]);
    setStaffList([]);
    setAuditLogs([]);
    setDemoReceipts({});
    setAllPrograms(programs);
    setDraftSettings(settings);
    setInspectBooking(null);
    setInspectReceipts([]);
    setEditingProg(null);
    setLoginEmail('');
    setLoginPassword('');
    setLoginError('');
  };

  const logAudit = async (action: string, entityType: string, entityId: string, details: string) => {
    const id = `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    if (isDemoMode) {
      updateDemoState((prev) => ({
        ...prev,
        auditLogs: [
          {
            id,
            action: action.slice(0, 120),
            entityType: entityType.slice(0, 60),
            entityId: entityId.slice(0, 128),
            actorUid: 'demo-admin',
            actorName: 'حساب تجريبي',
            actorRole: 'director',
            details: `${details.slice(0, 360)} (تجريبي)`,
            createdAt: new Date().toISOString().slice(0, 10),
          },
          ...prev.auditLogs,
        ],
      }));
      return;
    }
    if (!user || !staffRole) return;
    try {
      await setDoc(doc(db, 'auditLogs', id), {
        action: action.slice(0, 120),
        entityType: entityType.slice(0, 60),
        entityId: entityId.slice(0, 128),
        actorUid: user.uid,
        actorName: (staffName || user.displayName || user.email || 'staff').slice(0, 120),
        actorRole: staffRole,
        details: details.slice(0, 400),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      console.error('Audit log error:', err);
    }
  };

  // Load authorized datasets (strictly skipped in Demo Mode)
  useEffect(() => {
    if (isDemoMode || !authReady || !user || !staffRole) return;

    const unsubBookings = onSnapshot(
      query(collection(db, 'bookings'), limit(150)),
      (snap) => {
        const list: Booking[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }));
        list.sort((a, b) => (b.bookingNumber > a.bookingNumber ? 1 : -1));
        setBookings(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'bookings')
    );

    const unsubPrograms = onSnapshot(
      query(collection(db, 'programs'), limit(60)),
      (snap) => {
        const list: TravelProgram[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<TravelProgram, 'id'>) }));
        list.sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
        setAllPrograms(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'programs')
    );

    const unsubReviews = onSnapshot(
      query(collection(db, 'reviews'), limit(100)),
      (snap) => {
        const list: Review[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
        setAllReviews(list);
      },
      (err) => console.error('Reviews list error:', err)
    );

    let unsubTx = () => {};
    if (isFinance) {
      unsubTx = onSnapshot(
        query(collection(db, 'transactions'), limit(200)),
        (snap) => {
          const list: FinancialTransaction[] = [];
          snap.forEach((d) =>
            list.push({ id: d.id, ...(d.data() as Omit<FinancialTransaction, 'id'>) })
          );
          list.sort((a, b) => (b.date > a.date ? 1 : -1));
          setTransactions(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'transactions')
      );
    }

    let unsubStaff = () => {};
    let unsubAudit = () => {};
    if (isDirector) {
      unsubStaff = onSnapshot(
        query(collection(db, 'staffByEmail'), limit(50)),
        (snap) => {
          const list: StaffMember[] = [];
          snap.forEach((d) => list.push(d.data() as StaffMember));
          setStaffList(list);
        },
        (err) => console.error('Staff list error:', err)
      );
      unsubAudit = onSnapshot(
        query(collection(db, 'auditLogs'), limit(100)),
        (snap) => {
          const list: AuditLog[] = [];
          snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<AuditLog, 'id'>) }));
          list.reverse();
          setAuditLogs(list);
        },
        (err) => console.error('Audit logs error:', err)
      );
    }

    return () => {
      unsubBookings();
      unsubPrograms();
      unsubReviews();
      unsubTx();
      unsubStaff();
      unsubAudit();
    };
  }, [isDemoMode, authReady, user, staffRole, isFinance, isDirector]);

  // Period filter helper
  const matchesPeriod = (dateStr?: string) => {
    if (period === 'all' || !dateStr) return true;
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return true;
    const now = new Date();
    const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
    if (period === 'today') return diffDays <= 1;
    if (period === 'week') return diffDays <= 7;
    if (period === 'month') return diffDays <= 31;
    if (period === 'year') return diffDays <= 366;
    return true;
  };

  // KPIs
  const kpis = useMemo(() => {
    const filteredTx = transactions.filter((t) => matchesPeriod(t.date));
    const totalIncome = filteredTx
      .filter((t) => t.type === 'income' || t.type === 'payment')
      .reduce((acc, t) => acc + (t.amount || 0), 0);
    const totalExpenses = filteredTx
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + (t.amount || 0), 0);
    const netProfit = totalIncome - totalExpenses;

    const totalBookings = bookings.length;
    const newCount = bookings.filter((b) => b.status === 'NEW').length;
    const confirmedCount = bookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED').length;
    const cancelledCount = bookings.filter((b) => b.status === 'CANCELLED' || b.status === 'REJECTED').length;
    const pendingPayments = bookings.filter((b) => b.status === 'UNDER_REVIEW' || b.status === 'PAYMENT_PENDING').length;

    const remainingReceivables = bookings
      .filter((b) => !['CANCELLED', 'REJECTED'].includes(b.status))
      .reduce((acc, b) => acc + Math.max(0, (b.totalAmount || 0) - (b.paidAmount || 0)), 0);

    const uniqueCustomers = new Set(bookings.map((b) => b.customerPhone || b.userId)).size;

    const statusBreakdown = Object.entries(
      bookings.reduce<Record<string, number>>((acc, b) => {
        acc[b.status] = (acc[b.status] || 0) + 1;
        return acc;
      }, {})
    ).map(([status, value]) => ({
      name: STATUS_META[status]?.ar || status,
      value,
    }));

    const tripStatsMap: Record<string, number> = {};
    bookings.forEach((b) => {
      const k = b.programTitle.slice(0, 22);
      tripStatsMap[k] = (tripStatsMap[k] || 0) + 1;
    });
    const tripStats = Object.entries(tripStatsMap).map(([name, count]) => ({ name, count }));

    return {
      totalIncome,
      totalExpenses,
      netProfit,
      totalBookings,
      newCount,
      confirmedCount,
      cancelledCount,
      pendingPayments,
      remainingReceivables,
      uniqueCustomers,
      statusBreakdown,
      tripStats,
    };
  }, [bookings, transactions, period]);

  // Derived Customers CRM
  const customersCrm = useMemo(() => {
    const map: Record<
      string,
      {
        key: string;
        name: string;
        phone: string;
        email: string;
        documentNumber: string;
        bookingsCount: number;
        totalAmount: number;
        paidAmount: number;
      }
    > = {};
    bookings.forEach((b) => {
      const key = b.customerPhone || b.userId;
      if (!map[key]) {
        map[key] = {
          key,
          name: b.customerName,
          phone: b.customerPhone,
          email: b.customerEmail,
          documentNumber: b.documentNumber,
          bookingsCount: 0,
          totalAmount: 0,
          paidAmount: 0,
        };
      }
      map[key].bookingsCount += 1;
      map[key].totalAmount += b.totalAmount || 0;
      map[key].paidAmount += b.paidAmount || 0;
    });
    return Object.values(map);
  }, [bookings]);

  const filteredBookings = bookings.filter((b) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      b.bookingNumber.toLowerCase().includes(q) ||
      b.customerName.toLowerCase().includes(q) ||
      b.customerPhone.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'ALL' || b.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openBookingInspector = async (bk: Booking) => {
    setInspectBooking(bk);
    setApproveAmount(Math.max(0, (bk.totalAmount || 0) - (bk.paidAmount || 0)));
    setAdminNoteInput(bk.adminNotes || '');
    if (isDemoMode) {
      setInspectReceipts(demoReceipts[bk.id] || []);
      return;
    }
    try {
      const snap = await getDocs(collection(db, 'bookings', bk.id, 'receipts'));
      const list: PaymentReceipt[] = [];
      snap.forEach((d) =>
        list.push({ id: d.id, ...(d.data() as Omit<PaymentReceipt, 'id'>) })
      );
      setInspectReceipts(list);
    } catch {
      setInspectReceipts([]);
    }
  };

  const handleUpdateBookingStatus = async (bk: Booking, newStatus: BookingStatus) => {
    if (isDemoMode) {
      const updatedNote = adminNoteInput.slice(0, 1000);
      const todayIso = new Date().toISOString().slice(0, 10);
      updateDemoState((prev) => ({
        ...prev,
        bookings: prev.bookings.map((item) =>
          item.id === bk.id
            ? { ...item, status: newStatus, adminNotes: updatedNote, updatedAt: todayIso }
            : item
        ),
      }));
      await logAudit('تحديث حالة حجز', 'booking', bk.id, `${bk.bookingNumber} -> ${newStatus}`);
      showNotice(`تم تحديث حالة الحجز التجريبي إلى ${STATUS_META[newStatus]?.ar}.`);
      setInspectBooking((prev) =>
        prev && prev.id === bk.id ? { ...prev, status: newStatus, adminNotes: updatedNote } : prev
      );
      return;
    }
    try {
      await updateDoc(doc(db, 'bookings', bk.id), {
        status: newStatus,
        adminNotes: adminNoteInput.slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'notifications', `ntf-${Date.now()}`), {
        userId: bk.userId,
        title: `تحديث حالة الحجز ${bk.bookingNumber}`,
        message: `أصبحت حالة طلبك الآن: ${STATUS_META[newStatus]?.ar || newStatus}.`,
        bookingNumber: bk.bookingNumber,
        read: false,
        createdAt: serverTimestamp(),
      });
      await logAudit('تحديث حالة حجز', 'booking', bk.id, `${bk.bookingNumber} -> ${newStatus}`);
      showNotice(`تم تحديث حالة الحجز إلى ${STATUS_META[newStatus]?.ar}.`);
      setInspectBooking((prev) => (prev && prev.id === bk.id ? { ...prev, status: newStatus } : prev));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `bookings/${bk.id}`);
    }
  };

  const handleApproveReceipt = async (bk: Booking, receipt: PaymentReceipt) => {
    if (!isFinance || (!isDemoMode && !user)) return;
    const paid = Number(approveAmount) || 0;
    if (paid <= 0) {
      showNotice('يرجى إدخال مبلغ مدفوع أكبر من صفر لاعتماد الدفع.');
      return;
    }
    if (isDemoMode) {
      const newPaidTotal = (bk.paidAmount || 0) + paid;
      const txId = `demo-tx-${Date.now()}`;
      const txDateVal = receipt.paymentDate || new Date().toISOString().slice(0, 10);
      updateDemoState((prev) => ({
        ...prev,
        bookings: prev.bookings.map((item) =>
          item.id === bk.id
            ? {
                ...item,
                paidAmount: newPaidTotal,
                status: 'CONFIRMED',
                adminNotes: adminNoteInput.slice(0, 1000),
                updatedAt: new Date().toISOString().slice(0, 10),
              }
            : item
        ),
        receipts: {
          ...prev.receipts,
          [bk.id]: (prev.receipts[bk.id] || []).map((r) =>
            r.id === receipt.id ? { ...r, reviewStatus: 'APPROVED' } : r
          ),
        },
        transactions: [
          {
            id: txId,
            type: 'payment',
            amount: paid,
            category: 'دفع حجز مؤكد',
            description: `اعتماد وصل دفع تجريبي للحجز ${bk.bookingNumber} — ${bk.customerName}`,
            bookingId: bk.id,
            bookingNumber: bk.bookingNumber,
            customerName: bk.customerName,
            paymentMethod: receipt.paymentMethod,
            reference: receipt.reference,
            date: txDateVal,
            recordedByUid: 'demo-admin',
            recordedByName: 'حساب تجريبي',
            isDemoData: true,
          },
          ...prev.transactions,
        ],
      }));
      await logAudit('اعتماد دفع', 'receipt', receipt.id, `${bk.bookingNumber} (${paid} DZD)`);
      showNotice('تم اعتماد الوصل التجريبي وتسجيل العملية في المحاسبة التجريبية فقط.');
      setInspectBooking(null);
      return;
    }
    if (!user) return;
    try {
      const newPaidTotal = (bk.paidAmount || 0) + paid;
      await updateDoc(doc(db, 'bookings', bk.id, 'receipts', receipt.id), {
        reviewStatus: 'APPROVED',
      });
      await updateDoc(doc(db, 'bookings', bk.id), {
        paidAmount: newPaidTotal,
        status: 'CONFIRMED',
        adminNotes: adminNoteInput.slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
      const txId = `tx-${Date.now()}`;
      await setDoc(doc(db, 'transactions', txId), {
        type: 'payment',
        amount: paid,
        category: 'دفع حجز مؤكد',
        description: `اعتماد وصل دفع للحجز ${bk.bookingNumber} — ${bk.customerName}`,
        bookingId: bk.id,
        bookingNumber: bk.bookingNumber,
        customerName: bk.customerName,
        paymentMethod: receipt.paymentMethod,
        reference: receipt.reference,
        date: receipt.paymentDate || new Date().toISOString().slice(0, 10),
        recordedByUid: user.uid,
        recordedByName: staffName || user.displayName || 'المسؤول المالي',
        isDemoData: false,
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'notifications', `ntf-${Date.now()}`), {
        userId: bk.userId,
        title: `تم تأكيد الدفع والحجز ${bk.bookingNumber}`,
        message: `تم التحقق من وصل الدفع بمبلغ ${formatDzd(paid)} وتأكيد حجزك بنجاح.`,
        bookingNumber: bk.bookingNumber,
        read: false,
        createdAt: serverTimestamp(),
      });
      await logAudit('اعتماد دفع', 'receipt', receipt.id, `${bk.bookingNumber} (${paid} DZD)`);
      showNotice('تم اعتماد الوصل وتسجيل العملية في المحاسبة وإشعار العميل.');
      setInspectBooking(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `bookings/${bk.id}`);
    }
  };

  const handleSeedInitialData = async () => {
    if (!isDirector) return;
    if (isDemoMode) {
      showNotice('الوضع التجريبي معزول تماماً ولا يعدّل قاعدة البيانات الحقيقية.');
      return;
    }
    setSeeding(true);
    try {
      await setDoc(doc(db, 'settings', 'agency'), {
        ...DEFAULT_AGENCY_SETTINGS,
        updatedAt: serverTimestamp(),
      });
      for (const prog of INITIAL_PROGRAMS) {
        const { id, ...rest } = prog;
        await setDoc(doc(db, 'programs', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await logAudit('تهيئة البيانات الأساسية', 'settings', 'agency', 'رفع البرامج المرجعية وإعدادات الوكالة');
      onRefreshPublic();
      showNotice('تم حفظ البرامج المرجعية الأصلية وإعدادات الوكالة في قاعدة البيانات بنجاح.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'programs');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveProgram = async (offer: Partial<TravelProgram>) => {
    if (!offer.titleAr || !offer.descriptionAr) {
      showNotice('يرجى إدخال عنوان ووصف العرض على الأقل.');
      return;
    }
    const id = offer.id || sanitizeId(offer.slug || `offer-${Date.now()}`);
    const defaultCover = DESTINATION_IMAGE_LIBRARY[0].url;
    const payload = {
      slug: sanitizeId(offer.slug || id),
      category: (offer.category || 'domestic') as ProgramCategory,
      customCategoryLabelAr: (offer.customCategoryLabelAr || '').slice(0, 80),
      destinationAr: (offer.destinationAr || '').slice(0, 120),
      status: (offer.status || 'available') as ProgramStatus,
      titleAr: offer.titleAr.slice(0, 160),
      titleFr: (offer.titleFr || offer.titleAr).slice(0, 160),
      titleEn: (offer.titleEn || offer.titleAr).slice(0, 160),
      subtitleAr: (offer.subtitleAr || '').slice(0, 240),
      subtitleFr: (offer.subtitleFr || '').slice(0, 240),
      subtitleEn: (offer.subtitleEn || '').slice(0, 240),
      descriptionAr: offer.descriptionAr.slice(0, 4000),
      departureDate: (offer.departureDate || '').slice(0, 80),
      returnDate: (offer.returnDate || '').slice(0, 80),
      bookingDeadline: (offer.bookingDeadline || '').slice(0, 80),
      durationAr: (offer.durationAr || '').slice(0, 80),
      departurePlaceAr: (offer.departurePlaceAr || 'تيارت').slice(0, 180),
      transportAr: (offer.transportAr || '').slice(0, 180),
      hotelName: (offer.hotelName || '').slice(0, 180),
      hotelDistance: (offer.hotelDistance || '').slice(0, 120),
      priceLabel: (
        offer.priceLabel ||
        (offer.priceAmount ? formatDzd(offer.priceAmount) : 'السعر عند التأكيد')
      ).slice(0, 120),
      priceAmount: Number(offer.priceAmount) || 0,
      totalPriceAmount: Number(offer.totalPriceAmount) || 0,
      availableSeats: Number(offer.availableSeats) || 0,
      audienceNote: (offer.audienceNote || '').slice(0, 160),
      termsAr: (offer.termsAr || '').slice(0, 1600),
      paymentTermsAr: (offer.paymentTermsAr || '').slice(0, 1200),
      requiredDocumentsAr: (offer.requiredDocumentsAr || '').slice(0, 1200),
      coverImage: (offer.coverImage || defaultCover).slice(0, 260000),
      videoUrl: (offer.videoUrl || '').slice(0, 400),
      roomPrices: offer.roomPrices || [],
      optionalExtras: offer.optionalExtras || [],
      included: offer.included || [],
      excluded: offer.excluded || [],
      itinerary: offer.itinerary || [],
      highlights: offer.highlights || [],
      contactPhones: offer.contactPhones || [settings.primaryPhone],
      gallery:
        offer.gallery && offer.gallery.length > 0
          ? offer.gallery
          : [{ url: offer.coverImage || defaultCover, captionAr: offer.destinationAr || offer.titleAr }],
      isPublished: offer.isPublished ?? true,
      isFeatured: offer.isFeatured ?? false,
      sortOrder: Number(offer.sortOrder) || 10,
      isDemoData: false,
      updatedAt: serverTimestamp(),
      ...(offer.id ? {} : { createdAt: serverTimestamp() }),
    };

    if (isDemoMode) {
      const demoId = offer.id || sanitizeId(`demo-${offer.slug || Date.now()}`);
      const todayIso = new Date().toISOString().slice(0, 10);
      const demoProg: TravelProgram = {
        ...payload,
        id: demoId,
        slug: sanitizeId(offer.slug || demoId),
        isDemoData: true,
        createdAt: offer.createdAt || todayIso,
        updatedAt: todayIso,
      };
      updateDemoState((prev) => {
        const exists = prev.programs.some((p) => p.id === demoId);
        const nextPrograms = exists
          ? prev.programs.map((p) => (p.id === demoId ? demoProg : p))
          : [...prev.programs, demoProg];
        nextPrograms.sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
        return { ...prev, programs: nextPrograms };
      });
      await logAudit(offer.id ? 'تعديل عرض' : 'إضافة عرض جديد', 'program', demoId, payload.titleAr);
      setEditingProg(null);
      showNotice(
        offer.id
          ? 'تم تحديث العرض داخل البيئة التجريبية فقط.'
          : 'تم إنشاء العرض التجريبي داخل لوحة المعاينة فقط.'
      );
      return;
    }

    try {
      await setDoc(doc(db, 'programs', id), payload, { merge: true });
      await logAudit(offer.id ? 'تعديل عرض' : 'إضافة عرض جديد', 'program', id, payload.titleAr);
      onRefreshPublic();
      setEditingProg(null);
      showNotice(offer.id ? 'تم تحديث العرض ومزامنته مباشرة مع الموقع.' : 'تم إنشاء العرض الجديد ونشره بنجاح.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `programs/${id}`);
    }
  };

  const handleCloneProgram = (prog: TravelProgram) => {
    const newSlug = sanitizeId(`${prog.slug}-copy-${Date.now().toString().slice(-4)}`);
    setEditingProg({
      ...prog,
      id: undefined,
      slug: newSlug,
      titleAr: `${prog.titleAr} (نسخة)`,
      status: 'draft',
      isPublished: false,
      isFeatured: false,
      sortOrder: allPrograms.length + 1,
    });
  };

  const handleToggleProgramPublish = async (prog: TravelProgram) => {
    if (isDemoMode) {
      updateDemoState((prev) => ({
        ...prev,
        programs: prev.programs.map((p) =>
          p.id === prog.id ? { ...p, isPublished: !prog.isPublished } : p
        ),
      }));
      await logAudit(
        prog.isPublished ? 'إخفاء عرض' : 'نشر عرض',
        'program',
        prog.id,
        prog.titleAr
      );
      showNotice(prog.isPublished ? 'تم إخفاء العرض التجريبي.' : 'تم نشر العرض التجريبي.');
      return;
    }
    try {
      await updateDoc(doc(db, 'programs', prog.id), {
        isPublished: !prog.isPublished,
        updatedAt: serverTimestamp(),
      });
      await logAudit(
        prog.isPublished ? 'إخفاء عرض' : 'نشر عرض',
        'program',
        prog.id,
        prog.titleAr
      );
      onRefreshPublic();
      showNotice(prog.isPublished ? 'تم إخفاء العرض مؤقتاً من الموقع.' : 'تم نشر العرض للزبائن مباشرة.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `programs/${prog.id}`);
    }
  };

  const handleToggleProgramFeatured = async (prog: TravelProgram) => {
    const next = !prog.isFeatured;
    if (isDemoMode) {
      updateDemoState((prev) => ({
        ...prev,
        programs: prev.programs.map((p) =>
          p.id === prog.id ? { ...p, isFeatured: next } : p
        ),
      }));
      await logAudit(next ? 'تمييز عرض بالرئيسية' : 'إلغاء تمييز عرض', 'program', prog.id, prog.titleAr);
      showNotice(next ? 'تم تمييز العرض التجريبي.' : 'تمت إزالة التمييز عن العرض التجريبي.');
      return;
    }
    try {
      await updateDoc(doc(db, 'programs', prog.id), {
        isFeatured: next,
        updatedAt: serverTimestamp(),
      });
      await logAudit(next ? 'تمييز عرض بالرئيسية' : 'إلغاء تمييز عرض', 'program', prog.id, prog.titleAr);
      onRefreshPublic();
      showNotice(next ? 'تم تمييز العرض في الصفحة الرئيسية.' : 'تمت إزالة التمييز من الصفحة الرئيسية.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `programs/${prog.id}`);
    }
  };

  const handleDeleteProgram = async (id: string) => {
    if (!isDirector) return;
    if (isDemoMode) {
      updateDemoState((prev) => ({
        ...prev,
        programs: prev.programs.filter((p) => p.id !== id),
      }));
      await logAudit('حذف عرض', 'program', id, 'حذف عرض تجريبي');
      showNotice('تم حذف العرض من البيئة التجريبية.');
      return;
    }
    try {
      await deleteDoc(doc(db, 'programs', id));
      await logAudit('حذف عرض', 'program', id, 'حذف العرض نهائياً');
      onRefreshPublic();
      showNotice('تم حذف العرض نهائياً.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `programs/${id}`);
    }
  };

  const offerStatsMap = useMemo(() => {
    const map: Record<string, { bookingsCount: number; bookedSeats: number }> = {};
    for (const b of bookings) {
      if (!b.programId || b.status === 'CANCELLED' || b.status === 'REJECTED') continue;
      if (!map[b.programId]) map[b.programId] = { bookingsCount: 0, bookedSeats: 0 };
      map[b.programId].bookingsCount += 1;
      map[b.programId].bookedSeats += Number(b.travelersCount) || 1;
    }
    return map;
  }, [bookings]);

  const filteredOffers = useMemo(() => {
    const q = offerSearch.trim().toLowerCase();
    return allPrograms.filter((p) => {
      if (offerCategoryFilter !== 'ALL' && p.category !== offerCategoryFilter) return false;
      if (offerStatusFilter !== 'ALL' && p.status !== offerStatusFilter) return false;
      if (q) {
        const hay = `${p.titleAr} ${p.destinationAr || ''} ${p.customCategoryLabelAr || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allPrograms, offerCategoryFilter, offerStatusFilter, offerSearch]);

  const handleAddTransaction = async () => {
    if (!isFinance || (!isDemoMode && !user)) return;
    const amt = Number(txAmount);
    if (!amt || amt <= 0 || !txDesc.trim()) {
      showNotice('يرجى إدخال مبلغ صحيح ووصف العملية المالية.');
      return;
    }
    const id = `${isDemoMode ? 'demo-' : ''}tx-${Date.now()}`;
    if (isDemoMode) {
      updateDemoState((prev) => ({
        ...prev,
        transactions: [
          {
            id,
            type: txType,
            amount: amt,
            category: txCategory.slice(0, 100),
            description: txDesc.trim().slice(0, 400),
            bookingId: '',
            bookingNumber: txBookingNumber.trim().slice(0, 40),
            customerName: '',
            paymentMethod: txMethod,
            reference: '',
            date: txDate,
            recordedByUid: 'demo-admin',
            recordedByName: 'حساب تجريبي',
            isDemoData: true,
          },
          ...prev.transactions,
        ],
      }));
      await logAudit('تسجيل عملية مالية', 'transaction', id, `${txType}: ${amt} DZD`);
      setTxAmount('');
      setTxDesc('');
      setTxBookingNumber('');
      showNotice('تم تسجيل العملية المالية داخل البيئة التجريبية فقط.');
      return;
    }
    if (!user) return;
    try {
      await setDoc(doc(db, 'transactions', id), {
        type: txType,
        amount: amt,
        category: txCategory.slice(0, 100),
        description: txDesc.trim().slice(0, 400),
        bookingId: '',
        bookingNumber: txBookingNumber.trim().slice(0, 40),
        customerName: '',
        paymentMethod: txMethod,
        reference: '',
        date: txDate,
        recordedByUid: user.uid,
        recordedByName: staffName || user.displayName || 'المسؤول المالي',
        isDemoData: false,
        createdAt: serverTimestamp(),
      });
      await logAudit('تسجيل عملية مالية', 'transaction', id, `${txType}: ${amt} DZD`);
      setTxAmount('');
      setTxDesc('');
      setTxBookingNumber('');
      showNotice('تم تسجيل العملية المالية بنجاح.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `transactions/${id}`);
    }
  };

  const handleAddStaff = async () => {
    if (!isDirector) return;
    const email = newStaffEmail.trim().toLowerCase();
    if (!email.includes('@') || !newStaffName.trim()) {
      showNotice('يرجى إدخال اسم الموظف وبريده الإلكتروني الصحيح في Google.');
      return;
    }
    if (isDemoMode) {
      const todayIso = new Date().toISOString().slice(0, 10);
      updateDemoState((prev) => ({
        ...prev,
        staff: [
          ...prev.staff.filter((s) => s.email !== email),
          {
            email,
            name: newStaffName.trim().slice(0, 120),
            role: newStaffRole,
            active: true,
            createdAt: todayIso,
          },
        ],
      }));
      await logAudit('إضافة موظف', 'staff', email, `${newStaffName} — ${newStaffRole}`);
      setNewStaffEmail('');
      setNewStaffName('');
      showNotice('تمت إضافة الموظف التجريبي داخل لوحة المعاينة فقط.');
      return;
    }
    try {
      await setDoc(doc(db, 'staffByEmail', email), {
        email,
        name: newStaffName.trim().slice(0, 120),
        role: newStaffRole,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAudit('إضافة موظف', 'staff', email, `${newStaffName} — ${newStaffRole}`);
      setNewStaffEmail('');
      setNewStaffName('');
      showNotice('تمت إضافة الموظف وتفعيل صلاحياته.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `staffByEmail/${email}`);
    }
  };

  const handleToggleReviewApproved = async (r: Review) => {
    if (isDemoMode) {
      updateDemoState((prev) => ({
        ...prev,
        reviews: prev.reviews.map((item) =>
          item.id === r.id ? { ...item, approved: !r.approved } : item
        ),
      }));
      await logAudit(r.approved ? 'إخفاء تقييم' : 'قبول تقييم', 'review', r.id, r.authorName);
      showNotice(r.approved ? 'تم إخفاء التقييم التجريبي.' : 'تم اعتماد التقييم التجريبي.');
      return;
    }
    await updateDoc(doc(db, 'reviews', r.id), { approved: !r.approved });
    showNotice(r.approved ? 'تم إخفاء التقييم.' : 'تم اعتماد التقييم ونشره.');
  };

  const handleDeleteReview = async (id: string) => {
    if (isDemoMode) {
      updateDemoState((prev) => ({
        ...prev,
        reviews: prev.reviews.filter((item) => item.id !== id),
      }));
      await logAudit('حذف تقييم', 'review', id, 'حذف تقييم تجريبي');
      showNotice('تم حذف التقييم التجريبي.');
      return;
    }
    await deleteDoc(doc(db, 'reviews', id));
    showNotice('تم حذف التقييم.');
  };

  const handleDeleteStaff = async (email: string) => {
    if (isDemoMode) {
      updateDemoState((prev) => ({
        ...prev,
        staff: prev.staff.filter((s) => s.email !== email),
      }));
      await logAudit('إزالة موظف', 'staff', email, 'حذف موظف تجريبي');
      showNotice('تم حذف الموظف التجريبي.');
      return;
    }
    await deleteDoc(doc(db, 'staffByEmail', email));
    showNotice('تم حذف الموظف.');
  };

  const handleSaveSettings = async () => {
    if (!isDirector) return;
    if (isDemoMode) {
      updateDemoState((prev) => ({
        ...prev,
        settings: { ...draftSettings },
      }));
      await logAudit('تحديث إعدادات الوكالة', 'settings', 'demo-agency', 'حفظ الإعدادات داخل البيئة التجريبية');
      showNotice('تم حفظ الإعدادات داخل الوضع التجريبي فقط دون تعديل الموقع الحقيقي.');
      return;
    }
    try {
      await setDoc(doc(db, 'settings', 'agency'), {
        ...draftSettings,
        updatedAt: serverTimestamp(),
      });
      await logAudit('تحديث إعدادات الوكالة', 'settings', 'agency', 'تعديل بيانات الاتصال والدفع والخريطة');
      onRefreshPublic();
      showNotice('تم حفظ إعدادات الوكالة المركزية بنجاح.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/agency');
    }
  };

  const exportBookingsExcel = () => {
    const rows = filteredBookings.map((b) => ({
      'رقم الحجز': b.bookingNumber,
      'العميل': b.customerName,
      'الهاتف': b.customerPhone,
      'البرنامج': b.programTitle,
      'النوع': BOOKING_TYPE_LABELS[b.bookingType]?.ar || b.bookingType,
      'المسافرون': b.travelersCount,
      'الإجمالي (دج)': b.totalAmount || 0,
      'المقبوض (دج)': b.paidAmount || 0,
      'المتبقي (دج)': Math.max(0, (b.totalAmount || 0) - (b.paidAmount || 0)),
      'طريقة الدفع': b.paymentMethod,
      'المرجع': b.paymentReference,
      'الحالة': STATUS_META[b.status]?.ar || b.status,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Bookings');
    XLSX.writeFile(wb, `amana-bookings-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const exportFinanceExcel = () => {
    const rows = transactions.map((t) => ({
      'التاريخ': t.date,
      'النوع': t.type === 'income' ? 'مدخول' : t.type === 'payment' ? 'دفع حجز' : 'مصروف',
      'الفئة': t.category,
      'الوصف': t.description,
      'المبلغ (دج)': t.amount,
      'طريقة الدفع': t.paymentMethod,
      'رقم الحجز': t.bookingNumber,
      'الموظف المسجل': t.recordedByName,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Finance');
    XLSX.writeFile(wb, `amana-finance-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // Unauthorized Gate (Real Owner Google Auth + Isolated Demo Access)
  if (!isDemoMode && (!user || !staffRole)) {
    return (
      <div dir="rtl" className="fixed inset-0 z-50 bg-[#041913] text-[#FAF8F2] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
        <div className="max-w-md w-full bg-[#06241B] border border-[#C8A24D]/40 rounded-3xl p-6 sm:p-8 text-center space-y-5 my-auto shadow-2xl">
          <div className="flex justify-center">
            <BrandMark variant="dark" size="lg" />
          </div>
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E5C97B]">
              <Lock className="w-4 h-4" />
              دخول محمي للإدارة والموظفين فقط
            </div>
            <h1 className="text-2xl font-extrabold">لوحة إدارة وكالة أمانة</h1>
            <p className="text-xs sm:text-sm text-[#FAF8F2]/75 leading-relaxed">
              دخول المالك مقتصر على حساب Google المصرّح به، أو يمكنك تجربة جميع أقسام اللوحة عبر الحساب التجريبي المعزول.
            </p>
          </div>

          {user && !staffRole && (
            <div className="p-3.5 rounded-xl bg-[#8F1D1D]/25 border border-red-400/30 text-xs text-red-100 leading-relaxed">
              حسابك الحالي (<span className="font-mono-num">{user.email}</span>) غير مُدرج ضمن طاقم الإدارة.
              يرجى مراجعة المدير لإضافتك أو تسجيل الدخول بحساب آخر.
            </div>
          )}

          {/* Demo Access Auto-Fill Form */}
          <form onSubmit={handleManualDemoSubmit} className="space-y-2.5 text-right bg-[#041913]/60 border border-[#C8A24D]/25 rounded-2xl p-4">
            <div>
              <label className="block text-[11px] font-bold text-[#E5C97B] mb-1">
                البريد الإلكتروني (للحساب التجريبي)
              </label>
              <input
                type="email"
                dir="ltr"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder={DEMO_ADMIN_EMAIL}
                className="w-full px-3.5 py-2 rounded-xl bg-[#06241B] border border-[#C8A24D]/35 text-sm text-[#FAF8F2] placeholder:text-[#FAF8F2]/35 font-mono-num focus:outline-none focus:border-[#E5C97B]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#E5C97B] mb-1">
                كلمة المرور
              </label>
              <input
                type="password"
                dir="ltr"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••••"
                className="w-full px-3.5 py-2 rounded-xl bg-[#06241B] border border-[#C8A24D]/35 text-sm text-[#FAF8F2] placeholder:text-[#FAF8F2]/35 font-mono-num focus:outline-none focus:border-[#E5C97B]"
              />
            </div>
            {loginError && (
              <p className="text-[11px] text-red-300 leading-relaxed">{loginError}</p>
            )}
            <button
              type="submit"
              disabled={demoEntering}
              className="w-full py-2 rounded-xl border border-[#C8A24D]/50 text-[#E5C97B] text-xs font-bold hover:bg-[#C8A24D]/15 cursor-pointer disabled:opacity-60"
            >
              تسجيل الدخول بالبيانات أعلاه
            </button>
          </form>

          {/* Primary Demo Access Quick Button */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleDemoAutoLogin}
              disabled={demoEntering}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-l from-[#C8A24D] via-[#E5C97B] to-[#C8A24D] text-[#06241B] font-extrabold text-sm hover:brightness-105 transition flex items-center justify-center gap-2 cursor-pointer shadow-lg disabled:opacity-70"
            >
              <FlaskConical className="w-4 h-4" />
              {demoEntering ? 'جارٍ فتح الحساب التجريبي...' : 'الدخول التجريبي (Demo Access)'}
            </button>
            <p className="text-[11px] text-[#FAF8F2]/60 leading-relaxed">
              يتم تعبئة <span className="font-mono-num text-[#E5C97B]">{DEMO_ADMIN_EMAIL}</span> تلقائياً وفتح بيئة تجريبية معزولة تماماً عن بيانات الوكالة الحقيقية.
            </p>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-[#FAF8F2]/40">
            <span className="h-px flex-1 bg-white/15" />
            <span>أو دخول المالك الرسمي</span>
            <span className="h-px flex-1 bg-white/15" />
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="w-full py-3 rounded-xl bg-[#0B4232] border border-[#C8A24D]/45 text-[#FAF8F2] font-bold text-sm hover:bg-[#125B45] cursor-pointer"
            >
              تسجيل الدخول بحساب Google المصرّح
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl border border-white/20 text-sm text-[#FAF8F2]/80 hover:bg-white/10 cursor-pointer"
            >
              العودة إلى الموقع العام
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: React.ElementType; allowed: boolean }[] = [
    { id: 'overview', label: 'لوحة المؤشرات', icon: BarChart3, allowed: true },
    { id: 'bookings', label: 'إدارة الحجوزات', icon: ClipboardList, allowed: true },
    { id: 'programs', label: 'العروض والبرامج', icon: BookOpen, allowed: isBookingsStaff },
    { id: 'customers', label: 'العملاء', icon: Users, allowed: true },
    { id: 'finance', label: 'المالية والمحاسبة', icon: Wallet, allowed: isFinance },
    { id: 'reviews', label: 'آراء الزبائن', icon: Star, allowed: isReception },
    { id: 'staff', label: 'الموظفون والسجل', icon: Shield, allowed: isDirector },
    { id: 'settings', label: 'إعدادات الوكالة', icon: Settings, allowed: isDirector },
  ];

  const PIE_COLORS = ['#0B4232', '#C8A24D', '#1D4E7A', '#8A6208', '#8F1D1D', '#556B62'];

  return (
    <div dir="rtl" className="fixed inset-0 z-50 bg-[#F4F1E8] text-[#12211B] flex flex-col lg:flex-row overflow-hidden">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#06241B] text-[#FAF8F2] flex flex-col border-l border-[#C8A24D]/25 shrink-0">
        <div className="p-5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-3">
            <BrandMark variant="dark" size="sm" />
            <div>
              <p className="font-bold text-sm leading-tight">
                {isDemoMode ? 'إدارة أمانة (تجريبي)' : 'إدارة أمانة'}
              </p>
              <p className="text-[11px] text-[#E5C97B]">
                {isDemoMode ? 'حساب تجريبي معزول' : effectiveRole ? ROLE_LABELS[effectiveRole]?.ar : ''}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-y-auto flex-1">
          {navItems
            .filter((n) => n.allowed)
            .map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C8A24D] text-[#06241B] font-bold'
                      : 'text-[#FAF8F2]/80 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
        </nav>

        <div className="hidden lg:block p-4 border-t border-white/10 space-y-2">
          <p className="text-xs text-[#FAF8F2]/70 truncate">
            {isDemoMode ? DEMO_ADMIN_EMAIL : user?.email}
          </p>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="flex-1 py-2 rounded-lg border border-white/20 text-xs hover:bg-white/10 cursor-pointer"
            >
              الموقع
            </button>
            <button
              onClick={() => {
                if (isDemoMode) {
                  handleExitDemo();
                } else {
                  void onSignOut();
                }
              }}
              className="px-3 py-2 rounded-lg border border-red-400/30 text-xs text-red-200 hover:bg-red-900/30 cursor-pointer"
              aria-label="خروج"
              title={isDemoMode ? 'خروج من الوضع التجريبي' : 'تسجيل الخروج'}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <div className="bg-white border-b border-[#E2DAC8] px-6 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <h1 className="text-lg font-extrabold text-[#06241B]">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
            <p className="text-xs text-[#556B62]">
              {isDemoMode
                ? 'وضع التجربة المعزول (بيانات وهمية) · لا يؤثر على بيانات وكالة أمانة الحقيقية'
                : 'وكالة أمانة للسياحة والأسفار – تيارت · متصل بقاعدة بيانات Firebase'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isDirector && !isDemoMode && (
              <button
                onClick={() => void handleSeedInitialData()}
                disabled={seeding}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F5EFE0] text-[#7D5E18] text-xs font-bold hover:bg-[#EFE3C4] cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                {seeding ? 'جارٍ الرفع...' : 'تحميل البرامج المرجعية'}
              </button>
            )}
            <button
              onClick={onClose}
              className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D0BE] text-xs font-semibold hover:bg-[#FAF8F2] cursor-pointer"
            >
              <X className="w-4 h-4" />
              إغلاق اللوحة
            </button>
          </div>
        </div>

        {isDemoMode && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-[#FAF2DB] border border-[#C8A24D]/60 text-[#5C440C] text-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-bold">
              <FlaskConical className="w-4 h-4 text-[#8A6208] shrink-0" />
              <span>
                وضع التجربة المعزول (Demo Mode) — جميع التعديلات والإضافات والحذف تُحفظ مؤقتاً في متصفحك فقط ولا تصل لبيانات المالك الحقيقية.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetDemoData}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#C8A24D]/50 text-[#5C440C] font-bold hover:bg-[#FAF8F2] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                إعادة ضبط البيانات
              </button>
              <button
                type="button"
                onClick={handleExitDemo}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#06241B] text-[#E5C97B] font-bold hover:bg-[#0B4232] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                خروج من التجربة
              </button>
            </div>
          </div>
        )}

        {toast && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-[#0B4232] text-[#E5C97B] text-xs font-bold">
            {toast}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* 1. OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all', label: 'الكل' },
                  { id: 'today', label: 'اليوم' },
                  { id: 'week', label: 'الأسبوع' },
                  { id: 'month', label: 'الشهر' },
                  { id: 'year', label: 'السنة' },
                ].map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPeriod(p.id as typeof period)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      period === p.id
                        ? 'bg-[#0B4232] text-[#FAF8F2]'
                        : 'bg-white border border-[#E2DAC8] text-[#334A41]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'إجمالي الحجوزات', val: String(kpis.totalBookings), sub: `جديدة: ${kpis.newCount}` },
                  { label: 'الحجوزات المؤكدة', val: String(kpis.confirmedCount), sub: `ملغاة: ${kpis.cancelledCount}` },
                  { label: 'المدفوعات المنتظرة', val: String(kpis.pendingPayments), sub: 'قيد المراجعة / الدفع' },
                  { label: 'عدد العملاء', val: String(kpis.uniqueCustomers), sub: 'عملاء فريدون' },
                  ...(isFinance
                    ? [
                        { label: 'المداخيل الفعلية المقبوضة', val: formatDzd(kpis.totalIncome), sub: 'عمليات مؤكدة' },
                        { label: 'إجمالي المصاريف', val: formatDzd(kpis.totalExpenses), sub: 'مصاريف مسجلة' },
                        { label: 'الأرباح الصافية', val: formatDzd(kpis.netProfit), sub: 'مداخيل − مصاريف' },
                        { label: 'المبالغ المتبقية (ديون)', val: formatDzd(kpis.remainingReceivables), sub: 'غير مقبوضة بعد' },
                      ]
                    : []),
                ].map((card) => (
                  <div key={card.label} className="bg-white border border-[#E2DAC8] rounded-2xl p-5">
                    <p className="text-xs text-[#556B62] font-medium">{card.label}</p>
                    <p className="text-2xl font-mono-num font-extrabold text-[#06241B] mt-2">
                      {card.val}
                    </p>
                    <p className="text-[11px] text-[#7D5E18] mt-1">{card.sub}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-[#E2DAC8] rounded-2xl p-5">
                  <h3 className="font-bold text-sm text-[#06241B] mb-4">إحصائيات الطلبات حسب الرحلة</h3>
                  <div className="h-64">
                    {kpis.tripStats.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-xs text-[#556B62]">
                        لا توجد حجوزات مسجلة بعد.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={kpis.tripStats}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2DAC8" />
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="count" fill="#0B4232" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                <div className="bg-white border border-[#E2DAC8] rounded-2xl p-5">
                  <h3 className="font-bold text-sm text-[#06241B] mb-4">توزيع حالات الحجوزات</h3>
                  <div className="h-64">
                    {kpis.statusBreakdown.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-xs text-[#556B62]">
                        لا توجد بيانات بعد.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={kpis.statusBreakdown}
                            dataKey="value"
                            nameKey="name"
                            outerRadius={90}
                            label
                          >
                            {kpis.statusBreakdown.map((_, idx) => (
                              <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. BOOKINGS */}
          {activeTab === 'bookings' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="بحث برقم الحجز أو اسم العميل..."
                    className="px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-white text-sm w-64"
                  />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-[#D8D0BE] bg-white text-sm"
                  >
                    <option value="ALL">جميع الحالات</option>
                    {Object.entries(STATUS_META).map(([k, v]) => (
                      <option key={k} value={k}>{v.ar}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={exportBookingsExcel}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B4232] text-white text-xs font-bold cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  تصدير Excel
                </button>
              </div>

              <div className="bg-white border border-[#E2DAC8] rounded-2xl overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#FAF8F2] text-[#06241B] border-b border-[#E2DAC8]">
                    <tr>
                      <th className="py-3 px-4 text-right font-bold">رقم الحجز</th>
                      <th className="py-3 px-4 text-right font-bold">العميل</th>
                      <th className="py-3 px-4 text-right font-bold">البرنامج</th>
                      <th className="py-3 px-4 text-right font-bold">الإجمالي</th>
                      <th className="py-3 px-4 text-right font-bold">المقبوض</th>
                      <th className="py-3 px-4 text-right font-bold">الحالة</th>
                      <th className="py-3 px-4 text-left font-bold">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1ECE0]">
                    {filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-[#556B62] text-sm">
                          لا توجد حجوزات مطابقة.
                        </td>
                      </tr>
                    ) : (
                      filteredBookings.map((b) => (
                        <tr key={b.id} className="hover:bg-[#FAF8F2]/70">
                          <td className="py-3 px-4 font-mono-num font-bold text-[#0B4232] whitespace-nowrap">
                            {b.bookingNumber}
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold">{b.customerName}</p>
                            <p className="text-xs font-mono-num text-[#556B62]" dir="ltr">{b.customerPhone}</p>
                          </td>
                          <td className="py-3 px-4 max-w-[220px] truncate">{b.programTitle}</td>
                          <td className="py-3 px-4 font-mono-num whitespace-nowrap">
                            {b.totalAmount > 0 ? formatDzd(b.totalAmount) : 'قيد التسعير'}
                          </td>
                          <td className="py-3 px-4 font-mono-num text-[#0A5A37] font-bold whitespace-nowrap">
                            {formatDzd(b.paidAmount || 0)}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className={`px-2.5 py-1 rounded text-xs font-bold ${STATUS_META[b.status]?.className}`}>
                              {STATUS_META[b.status]?.ar || b.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap text-left space-x-2 space-x-reverse">
                            <button
                              onClick={() => void openBookingInspector(b)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#06241B] text-[#E5C97B] text-xs font-semibold cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              مراجعة
                            </button>
                            <button
                              onClick={() => onPrintVoucher(b)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D0BE] text-xs font-semibold cursor-pointer"
                              aria-label="طباعة الوصل"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. DYNAMIC OFFERS & PROGRAMS MANAGER */}
          {activeTab === 'programs' && isBookingsStaff && (
            <div className="space-y-5">
              <div className="bg-white border border-[#E2DAC8] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
                  <input
                    value={offerSearch}
                    onChange={(e) => setOfferSearch(e.target.value)}
                    placeholder="بحث بعنوان العرض أو الوجهة..."
                    className="px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm w-56"
                  />
                  <select
                    value={offerCategoryFilter}
                    onChange={(e) => setOfferCategoryFilter(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm"
                  >
                    <option value="ALL">جميع الأنواع</option>
                    {Object.entries(OFFER_CATEGORY_META).map(([k, v]) => (
                      <option key={k} value={k}>{v.ar}</option>
                    ))}
                  </select>
                  <select
                    value={offerStatusFilter}
                    onChange={(e) => setOfferStatusFilter(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm"
                  >
                    <option value="ALL">جميع الحالات</option>
                    {Object.entries(OFFER_STATUS_META).map(([k, v]) => (
                      <option key={k} value={k}>{v.ar}</option>
                    ))}
                  </select>
                  <span className="text-xs text-[#556B62]">
                    العدد: <strong className="font-mono-num">{filteredOffers.length}</strong> / {allPrograms.length}
                  </span>
                </div>

                <button
                  onClick={() =>
                    setEditingProg({
                      category: 'domestic',
                      status: 'available',
                      isPublished: true,
                      isFeatured: false,
                      coverImage: DESTINATION_IMAGE_LIBRARY[0].url,
                      sortOrder: allPrograms.length + 1,
                      roomPrices: [],
                      optionalExtras: [],
                      included: [],
                      excluded: [],
                      itinerary: [],
                      highlights: [],
                      gallery: [],
                    })
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B4232] text-white text-sm font-bold hover:bg-[#125B45] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  إنشاء عرض جديد
                </button>
              </div>

              {filteredOffers.length === 0 ? (
                <div className="bg-white border border-[#E2DAC8] rounded-2xl p-10 text-center space-y-2">
                  <p className="font-bold text-[#06241B]">لا توجد عروض مطابقة للبحث أو التصفية</p>
                  <p className="text-xs text-[#556B62]">
                    يمكنك إنشاء عروض عمرة أو سياحة داخلية وخارجية أو فنادق أو طيران مباشرة من الزر أعلاه.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredOffers.map((p) => {
                    const stats = offerStatsMap[p.id] || { bookingsCount: 0, bookedSeats: 0 };
                    const remainingSeats =
                      p.availableSeats > 0 ? Math.max(0, p.availableSeats - stats.bookedSeats) : null;
                    const catLabel =
                      p.category === 'custom' && p.customCategoryLabelAr
                        ? p.customCategoryLabelAr
                        : OFFER_CATEGORY_META[p.category]?.ar || p.category;
                    const stMeta = OFFER_STATUS_META[p.status] || OFFER_STATUS_META.available;

                    return (
                      <div
                        key={p.id}
                        className="bg-white border border-[#E2DAC8] rounded-2xl overflow-hidden flex flex-col"
                      >
                        <div className="aspect-[4/3] bg-[#06241B] overflow-hidden">
                          <img
                            src={p.coverImage}
                            alt={p.titleAr}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <span className="font-bold text-[#7D5E18]">{catLabel}</span>
                              <span className={`px-2 py-0.5 rounded font-bold ${stMeta.className}`}>
                                {stMeta.ar}
                              </span>
                            </div>
                            <h3 className="font-extrabold text-sm text-[#06241B] leading-snug">
                              {p.titleAr}
                            </h3>
                            {p.destinationAr && (
                              <p className="text-xs text-[#556B62]">{p.destinationAr}</p>
                            )}
                            <p className="text-xs font-bold text-[#0B4232]">{p.priceLabel || formatDzd(p.priceAmount)}</p>

                            <div className="pt-2 mt-2 border-t border-[#F1ECE0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#3F554C]">
                              <span>
                                الحجوزات المرتبطة: <strong className="font-mono-num">{stats.bookingsCount}</strong>
                              </span>
                              <span>
                                {remainingSeats !== null ? (
                                  <>
                                    المتبقي: <strong className="font-mono-num text-[#0B4232]">{remainingSeats}</strong> / {p.availableSeats}
                                  </>
                                ) : (
                                  'مقاعد مفتوحة / عند التأكيد'
                                )}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#F1ECE0]">
                            <button
                              onClick={() => setEditingProg(p)}
                              className="flex-1 py-2 px-2 rounded-lg bg-[#0B4232] text-white text-xs font-bold cursor-pointer hover:bg-[#125B45]"
                            >
                              تعديل
                            </button>
                            <button
                              onClick={() => handleCloneProgram(p)}
                              className="p-2 rounded-lg border border-[#D8D0BE] text-[#334A41] hover:bg-[#FAF8F2] cursor-pointer"
                              title="نسخ العرض لإنشاء عرض جديد"
                              aria-label="نسخ"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => void handleToggleProgramPublish(p)}
                              className="p-2 rounded-lg border border-[#D8D0BE] text-[#334A41] hover:bg-[#FAF8F2] cursor-pointer"
                              title={p.isPublished ? 'إخفاء مؤقتاً' : 'نشر للعملاء'}
                              aria-label="نشر أو إخفاء"
                            >
                              {p.isPublished ? <Eye className="w-4 h-4 text-[#0A5A37]" /> : <EyeOff className="w-4 h-4 text-[#8A6208]" />}
                            </button>
                            <button
                              onClick={() => void handleToggleProgramFeatured(p)}
                              className="p-2 rounded-lg border border-[#D8D0BE] hover:bg-[#FAF8F2] cursor-pointer"
                              title={p.isFeatured ? 'إزالة من المميزة' : 'تمييز في الصفحة الرئيسية'}
                              aria-label="تمييز"
                            >
                              <Star className={`w-4 h-4 ${p.isFeatured ? 'text-[#C8A24D] fill-[#C8A24D]' : 'text-[#8C9993]'}`} />
                            </button>
                            {isDirector && (
                              <button
                                onClick={() => void handleDeleteProgram(p.id)}
                                className="p-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                                title="حذف العرض نهائياً"
                                aria-label="حذف"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 4. CUSTOMERS CRM */}
          {activeTab === 'customers' && (
            <div className="bg-white border border-[#E2DAC8] rounded-2xl overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#FAF8F2] border-b border-[#E2DAC8]">
                  <tr>
                    <th className="py-3 px-4 text-right font-bold">العميل</th>
                    <th className="py-3 px-4 text-right font-bold">الهاتف</th>
                    <th className="py-3 px-4 text-right font-bold">البريد</th>
                    <th className="py-3 px-4 text-right font-bold">رقم الوثيقة</th>
                    <th className="py-3 px-4 text-right font-bold">الحجوزات</th>
                    <th className="py-3 px-4 text-right font-bold">المدفوع</th>
                    <th className="py-3 px-4 text-right font-bold">المتبقي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1ECE0]">
                  {customersCrm.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-[#556B62]">لا توجد بيانات عملاء بعد.</td>
                    </tr>
                  ) : (
                    customersCrm.map((c) => (
                      <tr key={c.key}>
                        <td className="py-3 px-4 font-semibold">{c.name}</td>
                        <td className="py-3 px-4 font-mono-num" dir="ltr">{c.phone}</td>
                        <td className="py-3 px-4 text-xs text-[#556B62]">{c.email || '—'}</td>
                        <td className="py-3 px-4 font-mono-num text-xs">{c.documentNumber || '—'}</td>
                        <td className="py-3 px-4 font-mono-num">{c.bookingsCount}</td>
                        <td className="py-3 px-4 font-mono-num text-[#0A5A37] font-bold">{formatDzd(c.paidAmount)}</td>
                        <td className="py-3 px-4 font-mono-num text-[#8A6208] font-bold">
                          {formatDzd(Math.max(0, c.totalAmount - c.paidAmount))}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* 5. FINANCE & ACCOUNTING */}
          {activeTab === 'finance' && isFinance && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white border border-[#E2DAC8] rounded-2xl p-5">
                  <p className="text-xs text-[#556B62]">المداخيل الفعلية</p>
                  <p className="text-2xl font-mono-num font-extrabold text-[#0A5A37] mt-1">
                    {formatDzd(kpis.totalIncome)}
                  </p>
                </div>
                <div className="bg-white border border-[#E2DAC8] rounded-2xl p-5">
                  <p className="text-xs text-[#556B62]">المصاريف المسجلة</p>
                  <p className="text-2xl font-mono-num font-extrabold text-[#8F1D1D] mt-1">
                    {formatDzd(kpis.totalExpenses)}
                  </p>
                </div>
                <div className="bg-[#06241B] text-[#E5C97B] rounded-2xl p-5">
                  <p className="text-xs text-[#FAF8F2]/70">صافي الأرباح</p>
                  <p className="text-2xl font-mono-num font-extrabold mt-1">
                    {formatDzd(kpis.netProfit)}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-[#E2DAC8] rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-base">تسجيل عملية مالية جديدة</h3>
                  <button
                    onClick={exportFinanceExcel}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B4232] text-white text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    تصدير Excel
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                  <select value={txType} onChange={(e) => setTxType(e.target.value as typeof txType)} className="px-3 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm">
                    <option value="income">مدخول</option>
                    <option value="expense">مصروف</option>
                    <option value="payment">دفعة عميل</option>
                  </select>
                  <input type="number" placeholder="المبلغ (دج)" value={txAmount} onChange={(e) => setTxAmount(e.target.value)} className="px-3 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm font-mono-num" />
                  <input placeholder="الفئة (حافلات، فنادق...)" value={txCategory} onChange={(e) => setTxCategory(e.target.value)} className="px-3 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm" />
                  <input placeholder="رقم الحجز (اختياري)" value={txBookingNumber} onChange={(e) => setTxBookingNumber(e.target.value)} className="px-3 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm font-mono-num" />
                  <select value={txMethod} onChange={(e) => setTxMethod(e.target.value as typeof txMethod)} className="px-3 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm">
                    <option value="cash">نقداً</option>
                    <option value="ccp">CCP</option>
                    <option value="baridimob">BaridiMob</option>
                    <option value="bank">بنك</option>
                    <option value="other">أخرى</option>
                  </select>
                  <input type="date" value={txDate} onChange={(e) => setTxDate(e.target.value)} className="px-3 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm font-mono-num" />
                </div>
                <div className="flex gap-3">
                  <input placeholder="بيان / وصف العملية..." value={txDesc} onChange={(e) => setTxDesc(e.target.value)} className="flex-1 px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm" />
                  <button onClick={() => void handleAddTransaction()} className="px-6 py-2 rounded-lg bg-[#0B4232] text-white text-sm font-bold cursor-pointer">
                    حفظ العملية
                  </button>
                </div>
              </div>

              <div className="bg-white border border-[#E2DAC8] rounded-2xl overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#FAF8F2] border-b border-[#E2DAC8]">
                    <tr>
                      <th className="py-3 px-4 text-right font-bold">التاريخ</th>
                      <th className="py-3 px-4 text-right font-bold">النوع</th>
                      <th className="py-3 px-4 text-right font-bold">الفئة</th>
                      <th className="py-3 px-4 text-right font-bold">الوصف</th>
                      <th className="py-3 px-4 text-right font-bold">المبلغ</th>
                      <th className="py-3 px-4 text-right font-bold">الطريقة</th>
                      <th className="py-3 px-4 text-right font-bold">بواسطة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1ECE0]">
                    {transactions.length === 0 ? (
                      <tr><td colSpan={7} className="py-10 text-center text-[#556B62]">لا توجد عمليات مالية مسجلة بعد.</td></tr>
                    ) : (
                      transactions.map((t) => (
                        <tr key={t.id}>
                          <td className="py-3 px-4 font-mono-num text-xs">{t.date}</td>
                          <td className="py-3 px-4 font-bold text-xs">
                            <span className={t.type === 'expense' ? 'text-[#8F1D1D]' : 'text-[#0A5A37]'}>
                              {t.type === 'expense' ? 'مصروف' : t.type === 'payment' ? 'دفعة حجز' : 'مدخول'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs">{t.category}</td>
                          <td className="py-3 px-4">{t.description}</td>
                          <td className="py-3 px-4 font-mono-num font-bold">{formatDzd(t.amount)}</td>
                          <td className="py-3 px-4 text-xs uppercase">{t.paymentMethod}</td>
                          <td className="py-3 px-4 text-xs text-[#556B62]">{t.recordedByName}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. REVIEWS MODERATION */}
          {activeTab === 'reviews' && isReception && (
            <div className="space-y-3">
              {allReviews.length === 0 ? (
                <div className="bg-white border border-[#E2DAC8] rounded-xl p-10 text-center text-sm text-[#556B62]">
                  لا توجد تقييمات مرسلة حالياً.
                </div>
              ) : (
                allReviews.map((r) => (
                  <div key={r.id} className="bg-white border border-[#E2DAC8] rounded-2xl p-5 flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1 max-w-2xl">
                      <p className="font-bold text-sm text-[#06241B]">
                        {r.authorName} · <span className="text-[#C8A24D]">{'★'.repeat(r.rating)}</span> ·{' '}
                        <span className="text-xs text-[#556B62]">{r.programTitle}</span>
                      </p>
                      <p className="text-sm text-[#334A41]">{r.comment}</p>
                      <p className="text-xs font-semibold text-[#7D5E18]">
                        الحالة: {r.approved ? 'منشور في الموقع' : 'بانتظار الموافقة'}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => void handleToggleReviewApproved(r)}
                        className="px-4 py-2 rounded-lg bg-[#0B4232] text-white text-xs font-bold cursor-pointer"
                      >
                        {r.approved ? 'إخفاء' : 'قبول ونشر'}
                      </button>
                      <button
                        onClick={() => void handleDeleteReview(r.id)}
                        className="px-3 py-2 rounded-lg border border-red-200 text-red-700 text-xs cursor-pointer"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 7. STAFF & AUDIT LOG */}
          {activeTab === 'staff' && isDirector && (
            <div className="space-y-6">
              <div className="bg-white border border-[#E2DAC8] rounded-2xl p-6 space-y-4">
                <h3 className="font-bold text-base">إضافة موظف جديد وتحديد صلاحياته</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <input placeholder="اسم الموظف" value={newStaffName} onChange={(e) => setNewStaffName(e.target.value)} className="px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm" />
                  <input placeholder="بريد Google للموظف" dir="ltr" value={newStaffEmail} onChange={(e) => setNewStaffEmail(e.target.value)} className="px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm text-right" />
                  <select value={newStaffRole} onChange={(e) => setNewStaffRole(e.target.value as StaffRole)} className="px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm">
                    <option value="director">المدير العام</option>
                    <option value="finance">المسؤول المالي</option>
                    <option value="bookings">موظف الحجوزات</option>
                    <option value="reception">موظف الاستقبال</option>
                  </select>
                  <button onClick={() => void handleAddStaff()} className="py-2 rounded-lg bg-[#0B4232] text-white text-sm font-bold cursor-pointer">
                    إضافة وتفعيل
                  </button>
                </div>
              </div>

              <div className="bg-white border border-[#E2DAC8] rounded-2xl overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#FAF8F2] border-b border-[#E2DAC8]">
                    <tr>
                      <th className="py-3 px-4 text-right font-bold">الاسم</th>
                      <th className="py-3 px-4 text-right font-bold">البريد الإلكتروني</th>
                      <th className="py-3 px-4 text-right font-bold">الدور</th>
                      <th className="py-3 px-4 text-right font-bold">الحالة</th>
                      <th className="py-3 px-4 text-left font-bold">إدارة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1ECE0]">
                    <tr>
                      <td className="py-3 px-4 font-semibold">
                        {isDemoMode ? 'حساب تجريبي (مدير المعاينة)' : 'مالك المنصة (المدير المؤسس)'}
                      </td>
                      <td className="py-3 px-4 font-mono-num text-xs">
                        {isDemoMode ? DEMO_ADMIN_EMAIL : BOOTSTRAPPED_DIRECTOR_EMAIL}
                      </td>
                      <td className="py-3 px-4 text-xs font-bold text-[#0B4232]">المدير العام</td>
                      <td className="py-3 px-4 text-xs text-[#0A5A37]">
                        {isDemoMode ? 'نشط (بيئة معزولة)' : 'نشط دائماً'}
                      </td>
                      <td className="py-3 px-4 text-left text-xs text-[#556B62]">محمي</td>
                    </tr>
                    {staffList.map((s) => (
                      <tr key={s.email}>
                        <td className="py-3 px-4 font-semibold">{s.name}</td>
                        <td className="py-3 px-4 font-mono-num text-xs">{s.email}</td>
                        <td className="py-3 px-4 text-xs">{ROLE_LABELS[s.role]?.ar}</td>
                        <td className="py-3 px-4 text-xs">{s.active ? 'نشط' : 'موقوف'}</td>
                        <td className="py-3 px-4 text-left">
                          <button
                            onClick={() => void handleDeleteStaff(s.email)}
                            className="text-red-700 text-xs hover:underline cursor-pointer"
                          >
                            إزالة
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-white border border-[#E2DAC8] rounded-2xl p-6 space-y-3">
                <h3 className="font-bold text-base">سجل العمليات الإدارية (غير قابل للتعديل)</h3>
                <div className="divide-y divide-[#F1ECE0] max-h-72 overflow-y-auto">
                  {auditLogs.length === 0 ? (
                    <p className="text-xs text-[#556B62] py-4">لا توجد عمليات مسجلة بعد.</p>
                  ) : (
                    auditLogs.map((l) => (
                      <div key={l.id} className="py-2.5 flex flex-wrap justify-between gap-2 text-xs">
                        <span>
                          <strong className="text-[#06241B]">{l.actorName}</strong> ({ROLE_LABELS[l.actorRole]?.ar || l.actorRole}) — {l.action}: {l.details}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 8. SETTINGS */}
          {activeTab === 'settings' && isDirector && (
            <div className="space-y-6">
              <div className="bg-white border border-[#E2DAC8] rounded-2xl p-6 space-y-5">
                <h3 className="font-bold text-base text-[#06241B]">الإعدادات المركزية لوكالة أمانة تيارت</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#334A41] mb-1">البريد الإلكتروني الرسمي</label>
                    <input value={draftSettings.email} onChange={(e) => setDraftSettings({ ...draftSettings, email: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm font-mono-num" dir="ltr" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334A41] mb-1">الهاتف الرئيسي</label>
                    <input value={draftSettings.primaryPhone} onChange={(e) => setDraftSettings({ ...draftSettings, primaryPhone: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm font-mono-num" dir="ltr" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334A41] mb-1">رقم WhatsApp الرسمي (بصيغة دولية مثل 213779141545)</label>
                    <input value={draftSettings.whatsappNumber} onChange={(e) => setDraftSettings({ ...draftSettings, whatsappNumber: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm font-mono-num" dir="ltr" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334A41] mb-1">العنوان الرسمي</label>
                    <input value={draftSettings.addressAr} onChange={(e) => setDraftSettings({ ...draftSettings, addressAr: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334A41] mb-1">رقم حساب CCP الرسمي</label>
                    <input value={draftSettings.ccpAccount} onChange={(e) => setDraftSettings({ ...draftSettings, ccpAccount: e.target.value })} placeholder="أدخل رقم CCP الرسمي عند التوفر" className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm font-mono-num" dir="ltr" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334A41] mb-1">رقم BaridiMob / RIP الرسمي</label>
                    <input value={draftSettings.baridiMobRip} onChange={(e) => setDraftSettings({ ...draftSettings, baridiMobRip: e.target.value })} placeholder="أدخل رقم RIP الرسمي عند التوفر" className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm font-mono-num" dir="ltr" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334A41] mb-1">ملاحظات الدفع الرسمية</label>
                  <textarea rows={2} value={draftSettings.paymentNotesAr} onChange={(e) => setDraftSettings({ ...draftSettings, paymentNotesAr: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F2] text-sm" />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-[#334A41]">تحديد دبوس الوكالة الدقيق على خرائط Google (مقابل حديقة الرحمة – تيارت)</label>
                  <AgencyMap
                    lat={draftSettings.mapLat}
                    lng={draftSettings.mapLng}
                    agencyName={draftSettings.agencyNameAr}
                    address={draftSettings.addressAr}
                    language="ar"
                    heightClass="h-[320px]"
                    editable
                    onChangeCoords={(lat, lng) =>
                      setDraftSettings({ ...draftSettings, mapLat: lat, mapLng: lng })
                    }
                  />
                </div>

                <button onClick={() => void handleSaveSettings()} className="px-6 py-3 rounded-xl bg-[#0B4232] text-white text-sm font-bold hover:bg-[#125B45] cursor-pointer">
                  حفظ الإعدادات المركزية
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Booking Inspector & Receipt Review Modal */}
      {inspectBooking && (
        <div className="fixed inset-0 z-[65] bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-5 my-auto max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E2DAC8] pb-3">
              <div>
                <h3 className="font-bold text-base">مراجعة الحجز {inspectBooking.bookingNumber}</h3>
                <p className="text-xs text-[#556B62]">{inspectBooking.customerName} — {inspectBooking.customerPhone}</p>
              </div>
              <button onClick={() => setInspectBooking(null)} className="p-2 rounded-lg hover:bg-[#FAF8F2] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-sm space-y-1.5 bg-[#FAF8F2] p-4 rounded-xl">
              <p><strong>البرنامج:</strong> {inspectBooking.programTitle}</p>
              <p><strong>المسافرون:</strong> {inspectBooking.travelersCount} {inspectBooking.roomType ? `· ${inspectBooking.roomType}` : ''}</p>
              <p><strong>الإجمالي:</strong> {inspectBooking.totalAmount > 0 ? formatDzd(inspectBooking.totalAmount) : 'قيد التسعير'}</p>
              <p><strong>المدفوع المؤكد:</strong> {formatDzd(inspectBooking.paidAmount || 0)}</p>
              {inspectBooking.notes && <p><strong>ملاحظة العميل:</strong> {inspectBooking.notes}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334A41] mb-1">رد / ملاحظة الإدارة للعميل</label>
              <textarea rows={2} value={adminNoteInput} onChange={(e) => setAdminNoteInput(e.target.value)} className="w-full px-3.5 py-2 rounded-lg border border-[#D8D0BE] text-sm" />
            </div>

            <div>
              <p className="text-xs font-bold text-[#334A41] mb-2">تغيير حالة الحجز:</p>
              <div className="flex flex-wrap gap-2">
                {(['NEW', 'PENDING', 'PAYMENT_PENDING', 'UNDER_REVIEW', 'CONFIRMED', 'COMPLETED', 'REJECTED', 'CANCELLED'] as BookingStatus[]).map((st) => (
                  <button
                    key={st}
                    onClick={() => void handleUpdateBookingStatus(inspectBooking, st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer border ${
                      inspectBooking.status === st
                        ? 'bg-[#06241B] text-[#E5C97B] border-[#06241B]'
                        : 'border-[#D8D0BE] hover:bg-[#FAF8F2]'
                    }`}
                  >
                    {STATUS_META[st]?.ar}
                  </button>
                ))}
              </div>
            </div>

            {inspectReceipts.length > 0 && (
              <div className="space-y-3 border-t border-[#E2DAC8] pt-4">
                <h4 className="font-bold text-sm">وصولات الدفع المرفقة ({inspectReceipts.length})</h4>
                {inspectReceipts.map((r) => (
                  <div key={r.id} className="border border-[#E2DAC8] rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span>الطريقة: <strong>{r.paymentMethod.toUpperCase()}</strong> · المرجع: <strong className="font-mono-num">{r.reference}</strong></span>
                      <span className="font-bold text-[#7D5E18]">{r.reviewStatus}</span>
                    </div>
                    {r.imageDataUrl && (
                      <img src={r.imageDataUrl} alt="وصل الدفع" className="max-h-56 mx-auto rounded-lg border border-[#E2DAC8]" />
                    )}
                    {isFinance && r.reviewStatus === 'UNDER_REVIEW' && (
                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <input
                          type="number"
                          value={approveAmount}
                          onChange={(e) => setApproveAmount(Number(e.target.value) || 0)}
                          placeholder="المبلغ المتحقق منه (دج)"
                          className="px-3 py-2 rounded-lg border border-[#D8D0BE] text-xs font-mono-num w-44"
                        />
                        <button
                          onClick={() => void handleApproveReceipt(inspectBooking, r)}
                          className="px-4 py-2 rounded-lg bg-[#0A5A37] text-white text-xs font-bold cursor-pointer"
                        >
                          الموافقة على الدفع وتسجيله مالياً
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full Dynamic Offer Editor Modal */}
      {editingProg && (
        <OfferEditorModal
          initialOffer={editingProg}
          defaultPhone={isDemoMode ? draftSettings.primaryPhone : settings.primaryPhone}
          onSave={handleSaveProgram}
          onClose={() => setEditingProg(null)}
        />
      )}
    </div>
  );
};
