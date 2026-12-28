import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_DIRECTOR_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type { StaffMember, StaffRole } from '../types';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [staffRole, setStaffRole] = useState<StaffRole | null>(null);
  const [staffName, setStaffName] = useState<string>('');
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthError(null);

      if (!currentUser) {
        setStaffRole(null);
        setStaffName('');
        setAuthReady(true);
        return;
      }

      const email = currentUser.email?.toLowerCase() ?? '';
      if (currentUser.emailVerified && email === BOOTSTRAPPED_DIRECTOR_EMAIL) {
        setStaffRole('director');
        setStaffName(currentUser.displayName || 'المدير العام');
        setAuthReady(true);
        return;
      }

      if (currentUser.emailVerified && email) {
        try {
          const staffSnap = await getDoc(doc(db, 'staffByEmail', email));
          if (staffSnap.exists()) {
            const data = staffSnap.data() as StaffMember;
            if (data.active) {
              setStaffRole(data.role);
              setStaffName(data.name || currentUser.displayName || email);
            } else {
              setStaffRole(null);
              setStaffName('');
            }
          } else {
            setStaffRole(null);
            setStaffName('');
          }
        } catch {
          setStaffRole(null);
          setStaffName('');
        }
      } else {
        setStaffRole(null);
        setStaffName('');
      }

      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const u = cred.user;
      if (u && u.emailVerified && u.email) {
        const custRef = doc(db, 'customers', u.uid);
        try {
          await setDoc(
            custRef,
            {
              uid: u.uid,
              name: (u.displayName || u.email.split('@')[0]).slice(0, 140),
              email: u.email.slice(0, 160),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `customers/${u.uid}`);
        }
      }
      return u;
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.'
          : 'تعذر تسجيل الدخول بحساب Google. يرجى المحاولة مجدداً.';
      setAuthError(msg);
      return null;
    }
  };

  const signOutUser = async () => {
    await signOut(auth);
  };

  return {
    user,
    authReady,
    staffRole,
    staffName,
    isStaff: staffRole !== null,
    isDirector: staffRole === 'director',
    isFinance: staffRole === 'director' || staffRole === 'finance',
    isBookingsStaff: staffRole === 'director' || staffRole === 'bookings',
    isReception: staffRole === 'director' || staffRole === 'reception',
    authError,
    signInWithGoogle,
    signOutUser,
  };
}
