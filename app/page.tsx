'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Wallet,
  ArrowLeftRight,
  Plus,
  LogOut,
  Sun,
  Moon,
  ShieldCheck,
  LayoutGrid,
  User,
  Eye,
  EyeOff,
  Zap,
  X,
  ShoppingBag,
  Utensils,
  Car,
  Gift,
  Info,
  Sparkles,
  Trash2,
  Pencil,
  Camera,
  Mail,
  KeyRound,
  MessageSquarePlus,
  ExternalLink,
} from 'lucide-react';

type WalletItem = {
  id: string;
  name: string;
  type: string;
  balance: number;
};

type TransactionItem = {
  id: string;
  wallet_id: string;
  to_wallet_id?: string | null;
  type: 'income' | 'expense' | 'transfer';
  amount: number;
  note: string | null;
  date: string;
};

type ActiveTab = 'dashboard' | 'wallets' | 'transactions' | 'profile';

const DEVELOPER_EMAIL = 'agungsurya96@protonmail.com';
const IDLE_TIMEOUT_MS = 2 * 60 * 1000; // 2 menit (120.000 ms)

function toLocalDateStr(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function HomePage() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [userId, setUserId] = useState<string | null>(null);
  const [username, setUsername] = useState<string>('User');
  const [userEmail, setUserEmail] = useState<string>('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [idleExpiredNotice, setIdleExpiredNotice] = useState(false);

  // Account security modals
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [savingEmail, setSavingEmail] = useState(false);

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [hideBalance, setHideBalance] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);

  const [dateInfo, setDateInfo] = useState({
    todayStr: '',
    yesterdayStr: '',
    monthPrefix: '',
  });

  // Auth states
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loadingLogin, setLoadingLogin] = useState(false);

  // Finance states
  const [wallets, setWallets] = useState<WalletItem[]>([]);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [walletName, setWalletName] = useState('');
  const [walletBalance, setWalletBalance] = useState('');
  const [savingWallet, setSavingWallet] = useState(false);
  const [deletingWalletId, setDeletingWalletId] = useState<string | null>(null);
  const [deletingTxId, setDeletingTxId] = useState<string | null>(null);

  // Edit wallet modal states
  const [editingWallet, setEditingWallet] = useState<WalletItem | null>(null);
  const [editWalletName, setEditWalletName] = useState('');
  const [editWalletBalance, setEditWalletBalance] = useState('');
  const [updatingWallet, setUpdatingWallet] = useState(false);

  // Edit transaction modal states
  const [editingTx, setEditingTx] = useState<TransactionItem | null>(null);
  const [editTxWalletId, setEditTxWalletId] = useState('');
  const [editToWalletId, setEditToWalletId] = useState('');
  const [editTxAmount, setEditTxAmount] = useState('');
  const [editTxNote, setEditTxNote] = useState('');
  const [updatingTx, setUpdatingTx] = useState(false);

  // Quick Add Transaction Modal states
  const [txType, setTxType] = useState<'expense' | 'income' | 'transfer'>('expense');
  const [txWalletId, setTxWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txNote, setTxNote] = useState('');
  const [savingTx, setSavingTx] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('fintrack-theme');
    if (saved === 'light' || saved === 'dark') {
      setTheme(saved);
    }

    const syncDeviceTime = () => {
      const now = new Date();
      const todayStr = toLocalDateStr(now);
      const yesterdayStr = toLocalDateStr(
        new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
      );
      const monthPrefix = todayStr.slice(0, 7);

      setDateInfo((prev) =>
        prev.todayStr === todayStr && prev.monthPrefix === monthPrefix
          ? prev
          : { todayStr, yesterdayStr, monthPrefix }
      );
    };

    syncDeviceTime();
    const interval = setInterval(syncDeviceTime, 30000);
    window.addEventListener('focus', syncDeviceTime);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', syncDeviceTime);
    };
  }, []);

  // AUTO-LOGOUT SETELAH 2 MENIT TIDAK ADA AKTIVITAS
  useEffect(() => {
    if (!userId) return;

    let lastActivityAt = Date.now();
    let isLoggingOut = false;

    const triggerAutoLogout = async () => {
      if (isLoggingOut) return;
      isLoggingOut = true;

      setShowAddModal(false);
      setShowEmailModal(false);
      setShowPasswordModal(false);
      setEditingWallet(null);
      setEditingTx(null);
      setIdleExpiredNotice(true);

      await supabase.auth.signOut();
      setUserId(null);
    };

    const resetActivity = () => {
      lastActivityAt = Date.now();
    };

    const checkIdle = () => {
      if (Date.now() - lastActivityAt >= IDLE_TIMEOUT_MS) {
        triggerAutoLogout();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkIdle();
      }
    };

    const activityEvents: (keyof WindowEventMap)[] = [
      'mousemove',
      'mousedown',
      'keydown',
      'touchstart',
      'scroll',
      'click',
    ];

    activityEvents.forEach((evt) =>
      window.addEventListener(evt, resetActivity, { passive: true })
    );
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const idleInterval = setInterval(checkIdle, 5000);

    return () => {
      activityEvents.forEach((evt) =>
        window.removeEventListener(evt, resetActivity)
      );
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearInterval(idleInterval);
    };
  }, [userId]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('fintrack-theme', next);
  };

  const isDark = theme === 'dark';

  const formatDots = (raw: string) => {
    const digits = raw.replace(/\D/g, '');
    if (!digits) return '';
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  };

  const parseNumberFromDots = (formatted: string) => {
    const digits = formatted.replace(/\D/g, '');
    return digits ? Number(digits) : 0;
  };

  const formatIDR = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    })
      .format(val)
      .replace(/\s+/g, '');

  const displayAmount = (val: number) => (hideBalance ? 'Rp••••••' : formatIDR(val));

  function formatRelativeDate(dateStr: string) {
    if (dateInfo.todayStr && dateStr === dateInfo.todayStr) return 'Hari ini';
    if (dateInfo.yesterdayStr && dateStr === dateInfo.yesterdayStr) return 'Kemarin';
    const [year, month, day] = dateStr.split('-').map(Number);
    if (!year || !month || !day) return dateStr;
    return new Date(year, month - 1, day).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
    });
  }

  async function loadProfileAndData(
    uid: string,
    fallbackEmail?: string,
    fallbackAvatar?: string | null
  ) {
    const { data: prof } = await supabase
      .from('profiles')
      .select('username, email, avatar_url')
      .eq('id', uid)
      .maybeSingle();

    const resolvedEmail = prof?.email || fallbackEmail || '';
    const resolvedUsername =
      prof?.username || (resolvedEmail ? resolvedEmail.split('@')[0] : 'User');
    const resolvedAvatar = prof?.avatar_url || fallbackAvatar || null;

    setUsername(resolvedUsername);
    setUserEmail(resolvedEmail);
    setAvatarUrl(resolvedAvatar);

    const { data: wData } = await supabase
      .from('wallets')
      .select('id, name, type, balance')
      .eq('user_id', uid)
      .order('created_at', { ascending: true });

    const { data: tData } = await supabase
      .from('transactions')
      .select('id, wallet_id, to_wallet_id, type, amount, note, date')
      .eq('user_id', uid)
      .order('created_at', { ascending: false })
      .limit(100);

    if (wData) {
      setWallets(wData);
      if (wData.length > 0) {
        setTxWalletId((prev) =>
          wData.some((item) => item.id === prev) ? prev : wData[0].id
        );
        const fallbackDest = wData.length > 1 ? wData[1].id : wData[0].id;
        setToWalletId((prev) =>
          wData.some((item) => item.id === prev) ? prev : fallbackDest
        );
      } else {
        setTxWalletId('');
        setToWalletId('');
      }
    }
    if (tData) setTransactions(tData);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      const uid = user?.id ?? null;
      setUserId(uid);
      if (uid) {
        const metaAvatar =
          typeof user?.user_metadata?.avatar_url === 'string'
            ? user.user_metadata.avatar_url
            : null;
        loadProfileAndData(uid, user?.email, metaAvatar);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      const uid = user?.id ?? null;
      setUserId(uid);
      if (uid) {
        setIdleExpiredNotice(false);
        const metaAvatar =
          typeof user?.user_metadata?.avatar_url === 'string'
            ? user.user_metadata.avatar_url
            : null;
        loadProfileAndData(uid, user?.email, metaAvatar);
      } else {
        setAvatarUrl(null);
      }
    });

    return () => authListener.subscription.unsubscribe();
  }, []);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !userId) return;

    if (!file.type.startsWith('image/')) {
      alert('Pilih file gambar (JPG, PNG, WEBP) ya bro.');
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      alert('Ukuran foto maksimal 3 MB ya bro.');
      return;
    }

    setUploadingAvatar(true);
    try {
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
      const filePath = `${userId}/avatar-${Date.now()}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadErr) {
        alert(`Gagal upload foto: ${uploadErr.message}`);
        return;
      }

      const { data: publicData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const publicUrl = publicData.publicUrl;

      await supabase.auth.updateUser({
        data: { avatar_url: publicUrl },
      });

      await supabase
        .from('profiles')
        .upsert({
          id: userId,
          username,
          email: userEmail,
          avatar_url: publicUrl,
        });

      setAvatarUrl(publicUrl);
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleUpdateEmail(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newEmail.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@')) {
      alert('Masukkan alamat email yang valid.');
      return;
    }

    setSavingEmail(true);
    try {
      const { error } = await supabase.auth.updateUser({ email: cleaned });
      if (error) {
        alert(`Gagal ubah email: ${error.message}`);
        return;
      }

      if (userId) {
        await supabase
          .from('profiles')
          .upsert({
            id: userId,
            username,
            email: cleaned,
            avatar_url: avatarUrl,
          });
      }

      setUserEmail(cleaned);
      setShowEmailModal(false);
      setNewEmail('');
      alert('Permintaan ubah email terkirim! Cek inbox email lama/baru jika diminta verifikasi.');
    } finally {
      setSavingEmail(false);
    }
  }

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 6) {
      alert('Password baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      alert('Konfirmasi password tidak sama.');
      return;
    }

    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        alert(`Gagal ubah password: ${error.message}`);
        return;
      }

      setShowPasswordModal(false);
      setNewPassword('');
      setConfirmPassword('');
      alert('Password berhasil diperbarui!');
    } finally {
      setSavingPassword(false);
    }
  }

  const feedbackMailto = `mailto:${DEVELOPER_EMAIL}?subject=${encodeURIComponent(
    `[Fintrack] Saran & Masukan dari ${username}`
  )}&body=${encodeURIComponent(
    `Halo Agung,\n\nBerikut saran & masukan saya untuk aplikasi Fintrack:\n\n\n---\nAkun: ${username} (${userEmail})`
  )}`;

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoadingLogin(true);

    try {
      if (authMode === 'register') {
        const cleanUsername = regUsername.trim().toLowerCase();
        const cleanEmail = regEmail.trim().toLowerCase();

        if (!cleanUsername || !cleanEmail || password.length < 6) {
          alert('Isi username, email, dan password minimal 6 karakter.');
          return;
        }

        const { data: existingUser } = await supabase
          .from('profiles')
          .select('id')
          .eq('username', cleanUsername)
          .maybeSingle();

        if (existingUser) {
          alert('Username sudah dipakai, coba yang lain ya bro.');
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { username: cleanUsername } },
        });

        if (error) {
          alert(error.message);
          return;
        }

        if (data.user) {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            username: cleanUsername,
            email: cleanEmail,
          });
        }

        alert('Akun berhasil dibuat! Silakan masuk sekarang.');
        setAuthMode('login');
        setIdentifier(cleanUsername);
        setPassword('');
      } else {
        const rawInput = identifier.trim().toLowerCase();
        let loginEmail = rawInput;

        if (!rawInput.includes('@')) {
          const { data: profile, error: profErr } = await supabase
            .from('profiles')
            .select('email')
            .eq('username', rawInput)
            .maybeSingle();

          if (profErr || !profile?.email) {
            alert('Username atau password salah.');
            return;
          }
          loginEmail = profile.email;
        }

        const { error } = await supabase.auth.signInWithPassword({
          email: loginEmail,
          password,
        });

        if (error) {
          alert('Username/email atau password salah.');
        } else {
          setIdleExpiredNotice(false);
          setPassword('');
        }
      }
    } finally {
      setLoadingLogin(false);
    }
  }

  async function handleAddWallet(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !walletName.trim()) return;
    const initBal = parseNumberFromDots(walletBalance);

    setSavingWallet(true);
    try {
      const { error } = await supabase.from('wallets').insert([
        {
          user_id: userId,
          name: walletName.trim(),
          type: 'cash',
          balance: initBal,
        },
      ]);

      if (error) {
        alert(`Gagal simpan dompet: ${error.message}`);
        return;
      }

      setWalletName('');
      setWalletBalance('');
      await loadProfileAndData(userId, userEmail, avatarUrl);
    } finally {
      setSavingWallet(false);
    }
  }

  function openEditWalletModal(wallet: WalletItem) {
    setEditingWallet(wallet);
    setEditWalletName(wallet.name);
    setEditWalletBalance(formatDots(String(Math.round(Number(wallet.balance)))));
  }

  async function handleUpdateWallet(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !editingWallet || !editWalletName.trim()) return;
    const nextBal = parseNumberFromDots(editWalletBalance);

    setUpdatingWallet(true);
    try {
      const { error } = await supabase
        .from('wallets')
        .update({
          name: editWalletName.trim(),
          balance: nextBal,
        })
        .eq('id', editingWallet.id)
        .eq('user_id', userId);

      if (error) {
        alert(`Gagal update dompet: ${error.message}`);
        return;
      }

      setEditingWallet(null);
      await loadProfileAndData(userId, userEmail, avatarUrl);
    } finally {
      setUpdatingWallet(false);
    }
  }

  async function handleDeleteWallet(wallet: WalletItem) {
    if (!userId) return;
    const confirmed = window.confirm(
      `Hapus dompet "${wallet.name}"? Riwayat transaksi terkait dompet ini juga akan ikut terhapus.`
    );
    if (!confirmed) return;

    setDeletingWalletId(wallet.id);
    try {
      const { error } = await supabase
        .from('wallets')
        .delete()
        .eq('id', wallet.id)
        .eq('user_id', userId);

      if (error) {
        alert(`Gagal hapus dompet: ${error.message}`);
        return;
      }

      await loadProfileAndData(userId, userEmail, avatarUrl);
    } finally {
      setDeletingWalletId(null);
    }
  }

  async function handleAddTransaction(e: React.FormEvent) {
    e.preventDefault();
    const amt = parseNumberFromDots(txAmount);
    if (!userId || !txWalletId || !amt || amt <= 0) return;

    if (txType === 'transfer' && (!toWalletId || toWalletId === txWalletId)) {
      alert('Pilih dompet tujuan yang berbeda untuk transfer.');
      return;
    }

    setSavingTx(true);
    try {
      const txDate = dateInfo.todayStr || toLocalDateStr(new Date());

      const { error: insertErr } = await supabase.from('transactions').insert([
        {
          user_id: userId,
          wallet_id: txWalletId,
          to_wallet_id: txType === 'transfer' ? toWalletId : null,
          type: txType,
          amount: amt,
          note: txNote.trim() || null,
          date: txDate,
        },
      ]);

      if (insertErr) {
        alert(insertErr.message);
        return;
      }

      const sourceWallet = wallets.find((w) => w.id === txWalletId);
      if (sourceWallet) {
        const nextSourceBal =
          txType === 'income'
            ? Number(sourceWallet.balance) + amt
            : Number(sourceWallet.balance) - amt;

        await supabase
          .from('wallets')
          .update({ balance: nextSourceBal })
          .eq('id', txWalletId);
      }

      if (txType === 'transfer' && toWalletId) {
        const destWallet = wallets.find((w) => w.id === toWalletId);
        if (destWallet) {
          await supabase
            .from('wallets')
            .update({ balance: Number(destWallet.balance) + amt })
            .eq('id', toWalletId);
        }
      }

      setTxAmount('');
      setTxNote('');
      setShowAddModal(false);
      await loadProfileAndData(userId, userEmail, avatarUrl);
    } finally {
      setSavingTx(false);
    }
  }

  function openEditTxModal(tx: TransactionItem) {
    setEditingTx(tx);
    setEditTxWalletId(tx.wallet_id);
    setEditToWalletId(tx.to_wallet_id || '');
    setEditTxAmount(formatDots(String(Math.round(Number(tx.amount)))));
    setEditTxNote(tx.note || '');
  }

  async function handleUpdateTransaction(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !editingTx) return;

    const nextAmt = parseNumberFromDots(editTxAmount);
    if (!editTxWalletId || !nextAmt || nextAmt <= 0) return;

    if (
      editingTx.type === 'transfer' &&
      (!editToWalletId || editToWalletId === editTxWalletId)
    ) {
      alert('Pilih dompet tujuan yang berbeda untuk transfer.');
      return;
    }

    setUpdatingTx(true);
    try {
      const balanceDeltaMap = new Map<string, number>();
      const addDelta = (wid: string, delta: number) => {
        balanceDeltaMap.set(wid, (balanceDeltaMap.get(wid) ?? 0) + delta);
      };

      const oldAmt = Number(editingTx.amount);
      if (editingTx.type === 'income') {
        addDelta(editingTx.wallet_id, -oldAmt);
      } else if (editingTx.type === 'expense') {
        addDelta(editingTx.wallet_id, oldAmt);
      } else if (editingTx.type === 'transfer') {
        addDelta(editingTx.wallet_id, oldAmt);
        if (editingTx.to_wallet_id) {
          addDelta(editingTx.to_wallet_id, -oldAmt);
        }
      }

      if (editingTx.type === 'income') {
        addDelta(editTxWalletId, nextAmt);
      } else if (editingTx.type === 'expense') {
        addDelta(editTxWalletId, -nextAmt);
      } else if (editingTx.type === 'transfer') {
        addDelta(editTxWalletId, -nextAmt);
        if (editToWalletId) {
          addDelta(editToWalletId, nextAmt);
        }
      }

      const { error: updErr } = await supabase
        .from('transactions')
        .update({
          wallet_id: editTxWalletId,
          to_wallet_id: editingTx.type === 'transfer' ? editToWalletId : null,
          amount: nextAmt,
          note: editTxNote.trim() || null,
        })
        .eq('id', editingTx.id)
        .eq('user_id', userId);

      if (updErr) {
        alert(`Gagal update transaksi: ${updErr.message}`);
        return;
      }

      for (const [wid, delta] of balanceDeltaMap.entries()) {
        if (delta === 0) continue;
        const targetWallet = wallets.find((w) => w.id === wid);
        if (targetWallet) {
          await supabase
            .from('wallets')
            .update({ balance: Number(targetWallet.balance) + delta })
            .eq('id', wid);
        }
      }

      setEditingTx(null);
      await loadProfileAndData(userId, userEmail, avatarUrl);
    } finally {
      setUpdatingTx(false);
    }
  }

  async function handleDeleteTransaction(tx: TransactionItem) {
    if (!userId) return;
    const label =
      tx.note ||
      (tx.type === 'income'
        ? 'Pemasukan'
        : tx.type === 'transfer'
        ? 'Transfer Dompet'
        : 'Pengeluaran');

    const confirmed = window.confirm(
      `Hapus transaksi "${label}" (${formatIDR(Number(tx.amount))})? Saldo dompet akan disesuaikan otomatis.`
    );
    if (!confirmed) return;

    setDeletingTxId(tx.id);
    try {
      const { error: delErr } = await supabase
        .from('transactions')
        .delete()
        .eq('id', tx.id)
        .eq('user_id', userId);

      if (delErr) {
        alert(`Gagal hapus transaksi: ${delErr.message}`);
        return;
      }

      const amt = Number(tx.amount);
      const sourceWallet = wallets.find((w) => w.id === tx.wallet_id);

      if (sourceWallet) {
        const revertedSourceBal =
          tx.type === 'income'
            ? Number(sourceWallet.balance) - amt
            : Number(sourceWallet.balance) + amt;

        await supabase
          .from('wallets')
          .update({ balance: revertedSourceBal })
          .eq('id', sourceWallet.id);
      }

      if (tx.type === 'transfer' && tx.to_wallet_id) {
        const destWallet = wallets.find((w) => w.id === tx.to_wallet_id);
        if (destWallet) {
          await supabase
            .from('wallets')
            .update({ balance: Number(destWallet.balance) - amt })
            .eq('id', destWallet.id);
        }
      }

      await loadProfileAndData(userId, userEmail, avatarUrl);
    } finally {
      setDeletingTxId(null);
    }
  }

  const totalBalance = wallets.reduce((acc, item) => acc + Number(item.balance), 0);

  const todayExpense = dateInfo.todayStr
    ? transactions
        .filter((t) => t.date === dateInfo.todayStr && t.type === 'expense')
        .reduce((acc, t) => acc + Number(t.amount), 0)
    : 0;

  const monthlyIncome = dateInfo.monthPrefix
    ? transactions
        .filter((t) => t.date.startsWith(dateInfo.monthPrefix) && t.type === 'income')
        .reduce((acc, t) => acc + Number(t.amount), 0)
    : 0;

  const monthlyExpense = dateInfo.monthPrefix
    ? transactions
        .filter((t) => t.date.startsWith(dateInfo.monthPrefix) && t.type === 'expense')
        .reduce((acc, t) => acc + Number(t.amount), 0)
    : 0;

  const monthlyFlowTotal = monthlyIncome + monthlyExpense;
  const incomeRatio =
    monthlyFlowTotal > 0 ? Math.round((monthlyIncome / monthlyFlowTotal) * 100) : 50;
  const expenseRatio = 100 - incomeRatio;
  const hasMonthlyFlow = monthlyFlowTotal > 0;

  function renderTxIcon(tx: TransactionItem) {
    const noteLower = (tx.note || '').toLowerCase();
    if (tx.type === 'transfer') {
      return (
        <div className="h-11 w-11 rounded-2xl bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0">
          <ArrowLeftRight className="w-5 h-5" />
        </div>
      );
    }
    if (tx.type === 'income') {
      return (
        <div className="h-11 w-11 rounded-2xl bg-[#D4F800]/20 text-[#D4F800] flex items-center justify-center shrink-0">
          <Gift className="w-5 h-5" />
        </div>
      );
    }
    if (noteLower.includes('ojek') || noteLower.includes('bensin') || noteLower.includes('transport')) {
      return (
        <div className="h-11 w-11 rounded-2xl bg-pink-500/15 text-pink-400 flex items-center justify-center shrink-0">
          <Car className="w-5 h-5" />
        </div>
      );
    }
    if (noteLower.includes('makan') || noteLower.includes('kopi') || noteLower.includes('roti')) {
      return (
        <div className="h-11 w-11 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
          <Utensils className="w-5 h-5" />
        </div>
      );
    }
    return (
      <div className="h-11 w-11 rounded-2xl bg-rose-500/15 text-rose-400 flex items-center justify-center shrink-0">
        <ShoppingBag className="w-5 h-5" />
      </div>
    );
  }

  const LiquidBackground = () => (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      <div
        className={`absolute -top-24 -left-24 h-80 w-80 rounded-full blur-[120px] transition-colors duration-500 ${
          isDark ? 'bg-[#D4F800]/20' : 'bg-[#D4F800]/45'
        }`}
      />
      <div
        className={`absolute top-1/3 -right-24 h-80 w-80 rounded-full blur-[125px] transition-colors duration-500 ${
          isDark ? 'bg-emerald-500/20' : 'bg-emerald-400/35'
        }`}
      />
      <div
        className={`absolute -bottom-24 left-1/4 h-72 w-72 rounded-full blur-[120px] transition-colors duration-500 ${
          isDark ? 'bg-cyan-500/20' : 'bg-sky-300/40'
        }`}
      />
      <div
        className={`absolute inset-0 backdrop-blur-2xl ${
          isDark ? 'bg-[#080B0F]/55' : 'bg-[#F3F5F8]/60'
        }`}
      />
    </div>
  );

  const InfoModal = () =>
    showInfoModal ? (
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
        <div
          className={`w-full max-w-md rounded-[32px] border p-6 space-y-4 ${
            isDark
              ? 'bg-[#12151B]/95 backdrop-blur-2xl border-white/15 text-white'
              : 'bg-white/95 backdrop-blur-2xl border-white text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-xl bg-[#D4F800] text-slate-950 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <h2 className="font-extrabold text-lg">Tentang & Panduan Fintrack</h2>
            </div>
            <button
              type="button"
              onClick={() => setShowInfoModal(false)}
              className="p-2 rounded-full hover:bg-slate-500/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            className={`text-sm space-y-3 leading-relaxed ${
              isDark ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            <p>
              <strong className={isDark ? 'text-white' : 'text-slate-900'}>
                1. Total Saldo & Pengeluaran Harian:
              </strong>{' '}
              Angka utama menampilkan total saldo seluruh dompet, sedangkan badge kanan atas menampilkan pengeluaran hari ini sesuai waktu perangkat dan reset tiap hari baru.
            </p>
            <p>
              <strong className={isDark ? 'text-white' : 'text-slate-900'}>
                2. Pemasukan & Pengeluaran Bulanan:
              </strong>{' '}
              Dihitung untuk bulan berjalan dan otomatis dihitung ulang setiap masuk bulan baru.
            </p>
            <p>
              <strong className={isDark ? 'text-white' : 'text-slate-900'}>
                3. Edit & Hapus Otomatis:
              </strong>{' '}
              Ubah atau hapus dompet maupun transaksi langsung dari daftarnya dengan penyesuaian saldo otomatis.
            </p>
            <p>
              <strong className={isDark ? 'text-white' : 'text-slate-900'}>
                4. Keamanan Auto-Logout 2 Menit:
              </strong>{' '}
              Demi menjaga privasi data keuanganmu, akun otomatis keluar jika tidak ada aktivitas selama 2 menit.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowInfoModal(false)}
            className="w-full rounded-2xl bg-[#D4F800] hover:brightness-95 text-slate-950 font-extrabold py-3 text-sm transition active:scale-[0.99]"
          >
            Mengerti, Gas!
          </button>
        </div>
      </div>
    ) : null;

  const glassSurface = isDark
    ? 'bg-white/[0.06] backdrop-blur-2xl border-white/[0.14] shadow-[0_16px_40px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.18)]'
    : 'bg-white/75 backdrop-blur-2xl border-white/85 shadow-[0_14px_34px_rgba(15,23,42,0.06),inset_0_1px_1px_rgba(255,255,255,0.95)]';

  const inputStyle = isDark
    ? 'bg-white/[0.07] border-white/[0.14] text-white placeholder:text-slate-400 focus:border-[#D4F800] outline-none'
    : 'bg-white/80 border-slate-200/80 text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white outline-none';

  // 1. HALAMAN LOGIN / REGISTER
  if (!userId) {
    return (
      <main
        className={`relative min-h-screen overflow-hidden flex items-center justify-center p-4 transition-colors duration-500 ${
          isDark ? 'bg-[#080B0F] text-white' : 'bg-[#F3F5F8] text-slate-900'
        }`}
      >
        <LiquidBackground />

        <div className="fixed top-5 right-5 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowInfoModal(true)}
            title="Informasi Aplikasi"
            className={`h-10 w-10 rounded-full flex items-center justify-center border backdrop-blur-2xl transition active:scale-95 ${
              isDark
                ? 'bg-white/10 border-white/15 text-slate-200 hover:bg-white/15'
                : 'bg-white/80 border-white text-slate-700 hover:bg-white shadow-sm'
            }`}
          >
            <Info className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            title="Ganti Tema"
            className={`h-10 w-10 rounded-full flex items-center justify-center border backdrop-blur-2xl transition active:scale-95 ${
              isDark
                ? 'bg-white/10 border-white/15 text-amber-300'
                : 'bg-white/80 border-white text-slate-700 shadow-sm'
            }`}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div
          className={`relative z-10 w-full max-w-[390px] rounded-[34px] border p-7 space-y-6 ${glassSurface}`}
        >
          <div
            className={`pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent ${
              isDark ? 'via-white/45' : 'via-white'
            } to-transparent`}
          />

          <div className="flex flex-col items-center text-center space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-[#D4F800] text-slate-950 font-extrabold text-xl flex items-center justify-center shadow-[0_8px_24px_rgba(212,248,0,0.3)]">
              F.
            </div>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border border-emerald-500/25 bg-emerald-500/10 text-emerald-500">
                <ShieldCheck className="w-3 h-3" />
                <span>Fintrack • Cloud Sync</span>
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight pt-0.5">
                {authMode === 'login' ? 'Selamat Datang' : 'Buat Akun Baru'}
              </h1>
              <p
                className={`text-xs sm:text-sm leading-relaxed max-w-[290px] mx-auto ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {authMode === 'login'
                  ? 'Kelola arus kas harian dan dompet pribadi Anda dengan aman.'
                  : 'Mulai catat arus kas dan atur keuangan harian lebih rapi.'}
              </p>
            </div>
          </div>

          {idleExpiredNotice && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/12 px-3.5 py-2.5 text-center text-xs font-medium text-amber-400">
              Sesi berakhir otomatis karena tidak ada aktivitas selama 2 menit. Silakan login kembali.
            </div>
          )}

          <div
            className={`grid grid-cols-2 gap-1 p-1 rounded-2xl border ${
              isDark ? 'bg-white/[0.04] border-white/10' : 'bg-slate-200/70 border-slate-200/60'
            }`}
          >
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`py-2.5 rounded-xl text-xs font-bold transition ${
                authMode === 'login'
                  ? 'bg-[#D4F800] text-slate-950 shadow-xs'
                  : isDark
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`py-2.5 rounded-xl text-xs font-bold transition ${
                authMode === 'register'
                  ? 'bg-[#D4F800] text-slate-950 shadow-xs'
                  : isDark
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daftar Akun
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-3.5">
            {authMode === 'login' ? (
              <div className="space-y-1">
                <label
                  className={`block text-[11px] font-semibold ml-1 ${
                    isDark ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  Username atau Email
                </label>
                <input
                  type="text"
                  required
                  placeholder=""
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className={`w-full rounded-2xl border px-4 py-3 text-sm transition ${inputStyle}`}
                />
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <label
                    className={`block text-[11px] font-semibold ml-1 ${
                      isDark ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    placeholder=""
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    className={`w-full rounded-2xl border px-4 py-3 text-sm transition ${inputStyle}`}
                  />
                </div>

                <div className="space-y-1">
                  <label
                    className={`block text-[11px] font-semibold ml-1 ${
                      isDark ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    Alamat Email
                  </label>
                  <input
                    type="email"
                    required
                    placeholder=""
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className={`w-full rounded-2xl border px-4 py-3 text-sm transition ${inputStyle}`}
                  />
                </div>
              </>
            )}

            <div className="space-y-1">
              <label
                className={`block text-[11px] font-semibold ml-1 ${
                  isDark ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder=""
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full rounded-2xl border px-4 py-3 text-sm transition ${inputStyle}`}
              />
              {authMode === 'register' && (
                <p
                  className={`text-[10px] ml-1 ${
                    isDark ? 'text-slate-500' : 'text-slate-400'
                  }`}
                >
                  Minimal 6 karakter
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loadingLogin}
              className="w-full mt-1 rounded-2xl bg-[#D4F800] hover:brightness-95 text-slate-950 font-extrabold py-3.5 text-sm shadow-[0_10px_24px_rgba(212,248,0,0.28)] transition active:scale-[0.99] disabled:opacity-60"
            >
              {loadingLogin
                ? 'Memproses...'
                : authMode === 'login'
                ? 'Masuk'
                : 'Buat Akun'}
            </button>
          </form>

          <div
            className={`flex flex-col items-center justify-center gap-1.5 text-[11px] font-medium ${
              isDark ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            <span>Free Palestine</span>
            <svg
              viewBox="0 0 6 3"
              className="w-4 h-2.5 rounded-[2px] shadow-xs shrink-0"
              aria-label="Bendera Palestina"
            >
              <rect width="6" height="1" y="0" fill="#000000" />
              <rect width="6" height="1" y="1" fill="#FFFFFF" />
              <rect width="6" height="1" y="2" fill="#009736" />
              <polygon points="0,0 2,1.5 0,3" fill="#EE2A35" />
            </svg>
          </div>
        </div>

        <InfoModal />
      </main>
    );
  }

  // 2. HALAMAN UTAMA (LIQUID GLASS + BUDGGT STYLE)
  return (
    <main
      className={`relative min-h-screen overflow-hidden transition-colors duration-300 pb-32 ${
        isDark ? 'bg-[#080B0F] text-white' : 'bg-[#F3F5F8] text-slate-900'
      }`}
    >
      <LiquidBackground />

      <div className="relative z-10 max-w-md mx-auto px-5 pt-6 space-y-6">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#D4F800] text-slate-950 font-extrabold text-base flex items-center justify-center shadow-sm">
              F.
            </div>
            <span className="font-extrabold text-xl tracking-tight">Fintrack</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowInfoModal(true)}
              title="Informasi Penggunaan Fintrack"
              className={`h-10 w-10 rounded-full flex items-center justify-center border backdrop-blur-xl transition active:scale-95 ${
                isDark
                  ? 'bg-white/[0.08] border-white/15 text-slate-200 hover:bg-white/[0.14]'
                  : 'bg-white/80 border-white text-slate-700 hover:bg-white shadow-xs'
              }`}
            >
              <Info className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title="Ganti Tema"
              className={`h-10 w-10 rounded-full flex items-center justify-center border backdrop-blur-xl transition active:scale-95 ${
                isDark
                  ? 'bg-white/[0.08] border-white/15 text-amber-300'
                  : 'bg-white/80 border-white text-slate-700 shadow-xs'
              }`}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {activeTab === 'dashboard' && (
          <>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-3xl font-extrabold tracking-tight">Dashboard</h1>
                <button
                  type="button"
                  onClick={() => setHideBalance((prev) => !prev)}
                  className={`p-1.5 rounded-full transition ${
                    isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {hideBalance ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <p className={`text-sm mt-0.5 ${isDark ? 'text-slate-300/80' : 'text-slate-600'}`}>
                Halo, <span className="capitalize font-medium">{username}</span>
              </p>
            </div>

            <section className="relative rounded-[30px] bg-[#12151B]/85 backdrop-blur-2xl text-white p-6 shadow-[0_20px_45px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.2)] border border-white/15 space-y-5 overflow-hidden">
              <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-slate-300">
                  <Zap className="w-3.5 h-3.5 text-[#D4F800] fill-[#D4F800]" />
                  <span>SEKILAS HARI INI</span>
                </div>

                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#FF5A9D]/15 text-[#FF5A9D] border border-[#FF5A9D]/25 tabular-nums">
                  Hari ini -{displayAmount(todayExpense)}
                </span>
              </div>

              <div>
                <p className="text-4xl font-extrabold tracking-tight tabular-nums leading-none">
                  {displayAmount(totalBalance)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-1 border-t border-white/10">
                <div className="pt-3">
                  <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">
                    PEMASUKAN
                  </p>
                  <p className="text-lg font-extrabold text-[#D4F800] tabular-nums mt-0.5">
                    {displayAmount(monthlyIncome)}
                  </p>
                </div>

                <div className="pt-3">
                  <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">
                    PENGELUARAN
                  </p>
                  <p className="text-lg font-extrabold text-[#FF5A9D] tabular-nums mt-0.5">
                    {displayAmount(monthlyExpense)}
                  </p>
                </div>
              </div>

              <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden flex gap-0.5 p-0.5">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    hasMonthlyFlow ? 'bg-[#D4F800]' : 'bg-white/20'
                  }`}
                  style={{ width: `${incomeRatio}%` }}
                />
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    hasMonthlyFlow ? 'bg-[#FF5A9D]' : 'bg-white/20'
                  }`}
                  style={{ width: `${expenseRatio}%` }}
                />
              </div>
            </section>

            <section className={`rounded-[30px] border p-5 space-y-4 ${glassSurface}`}>
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base tracking-tight">Transaksi Terbaru</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('transactions')}
                  className={`text-xs font-semibold transition ${
                    isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Semua
                </button>
              </div>

              {transactions.length === 0 ? (
                <div className="py-6 text-center space-y-2">
                  <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Belum ada transaksi.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-full bg-[#D4F800] text-slate-950"
                  >
                    <Plus className="w-3.5 h-3.5" /> Catat Sekarang
                  </button>
                </div>
              ) : (
                <ul className="space-y-3.5">
                  {transactions.slice(0, 5).map((tx) => {
                    const walletObj = wallets.find((w) => w.id === tx.wallet_id);
                    return (
                      <li key={tx.id} className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {renderTxIcon(tx)}
                          <div className="min-w-0">
                            <p className="font-bold text-sm truncate">
                              {tx.note ||
                                (tx.type === 'income'
                                  ? 'Pemasukan'
                                  : tx.type === 'transfer'
                                  ? 'Transfer Dompet'
                                  : 'Pengeluaran')}
                            </p>
                            <p
                              className={`text-xs truncate ${
                                isDark ? 'text-slate-400' : 'text-slate-500'
                              }`}
                            >
                              {walletObj?.name || 'Dompet'} • {formatRelativeDate(tx.date)}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`font-bold text-sm tabular-nums shrink-0 ${
                            tx.type === 'income'
                              ? isDark
                                ? 'text-[#D4F800]'
                                : 'text-[#658000]'
                              : tx.type === 'transfer'
                              ? 'text-sky-400'
                              : isDark
                              ? 'text-[#FF5A9D]'
                              : 'text-[#E11D74]'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                          {displayAmount(Number(tx.amount))}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        )}

        {activeTab === 'wallets' && (
          <div className="space-y-5">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Dompet Saya</h1>
              <p className={`text-sm mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Total Kekayaan: <span className="font-bold">{displayAmount(totalBalance)}</span>
              </p>
            </div>

            <div className="space-y-3">
              {wallets.map((w) => (
                <div
                  key={w.id}
                  className={`rounded-[26px] border p-5 flex items-center justify-between gap-3 ${glassSurface}`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="h-11 w-11 rounded-2xl bg-[#D4F800] text-slate-950 flex items-center justify-center shrink-0">
                      <Wallet className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-base truncate">{w.name}</p>
                      <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Dompet Aktif
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <p className="font-extrabold text-base sm:text-lg tabular-nums mr-0.5">
                      {displayAmount(Number(w.balance))}
                    </p>

                    <button
                      type="button"
                      onClick={() => openEditWalletModal(w)}
                      title={`Edit dompet ${w.name}`}
                      aria-label={`Edit dompet ${w.name}`}
                      className={`h-9 w-9 rounded-xl flex items-center justify-center transition active:scale-95 ${
                        isDark
                          ? 'bg-white/10 hover:bg-white/20 text-slate-200'
                          : 'bg-slate-200/80 hover:bg-slate-300/80 text-slate-700'
                      }`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      disabled={deletingWalletId === w.id}
                      onClick={() => handleDeleteWallet(w)}
                      title={`Hapus dompet ${w.name}`}
                      aria-label={`Hapus dompet ${w.name}`}
                      className="h-9 w-9 rounded-xl bg-rose-500/12 hover:bg-rose-500/25 text-rose-400 flex items-center justify-center transition active:scale-95 disabled:opacity-40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddWallet}
              className={`rounded-[28px] border p-5 space-y-3.5 ${glassSurface}`}
            >
              <h2 className="font-bold text-base">Tambah Dompet Baru</h2>
              <input
                type="text"
                required
                placeholder="Nama dompet (contoh: BCA, GoPay, Tunai)"
                value={walletName}
                onChange={(e) => setWalletName(e.target.value)}
                className={`w-full rounded-2xl border px-4 py-3 text-sm transition ${inputStyle}`}
              />
              <input
                type="text"
                inputMode="numeric"
                placeholder="Saldo awal (contoh: 500.000)"
                value={walletBalance}
                onChange={(e) => setWalletBalance(formatDots(e.target.value))}
                className={`w-full rounded-2xl border px-4 py-3 text-sm font-bold tabular-nums transition ${inputStyle}`}
              />
              <button
                type="submit"
                disabled={savingWallet}
                className="w-full rounded-2xl bg-[#D4F800] hover:brightness-95 text-slate-950 font-bold py-3 text-sm flex items-center justify-center gap-1.5 transition disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                <span>{savingWallet ? 'Menyimpan...' : 'Simpan Dompet'}</span>
              </button>
            </form>
          </div>
        )}

        {activeTab === 'transactions' && (
          <div className="space-y-5">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Riwayat Transaksi</h1>
              <p className={`text-sm mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Semua catatan pemasukan, pengeluaran & transfer
              </p>
            </div>

            <section className={`rounded-[28px] border p-5 space-y-4 ${glassSurface}`}>
              {transactions.length === 0 ? (
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Belum ada riwayat transaksi.
                </p>
              ) : (
                <ul className="space-y-4">
                  {transactions.map((tx) => {
                    const walletObj = wallets.find((w) => w.id === tx.wallet_id);
                    return (
                      <li key={tx.id} className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          {renderTxIcon(tx)}
                          <div className="min-w-0">
                            <p className="font-bold text-sm truncate">
                              {tx.note ||
                                (tx.type === 'income'
                                  ? 'Pemasukan'
                                  : tx.type === 'transfer'
                                  ? 'Transfer Dompet'
                                  : 'Pengeluaran')}
                            </p>
                            <p
                              className={`text-xs truncate ${
                                isDark ? 'text-slate-400' : 'text-slate-500'
                              }`}
                            >
                              {walletObj?.name || 'Dompet'} • {formatRelativeDate(tx.date)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`font-bold text-sm tabular-nums mr-0.5 ${
                              tx.type === 'income'
                                ? isDark
                                  ? 'text-[#D4F800]'
                                  : 'text-[#658000]'
                                : tx.type === 'transfer'
                                ? 'text-sky-400'
                                : isDark
                                ? 'text-[#FF5A9D]'
                                : 'text-[#E11D74]'
                            }`}
                          >
                            {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                            {displayAmount(Number(tx.amount))}
                          </span>

                          <button
                            type="button"
                            onClick={() => openEditTxModal(tx)}
                            title="Edit transaksi"
                            aria-label="Edit transaksi"
                            className={`h-8 w-8 rounded-xl flex items-center justify-center transition active:scale-95 ${
                              isDark
                                ? 'bg-white/10 hover:bg-white/20 text-slate-200'
                                : 'bg-slate-200/80 hover:bg-slate-300/80 text-slate-700'
                            }`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={deletingTxId === tx.id}
                            onClick={() => handleDeleteTransaction(tx)}
                            title="Hapus transaksi"
                            aria-label="Hapus transaksi"
                            className="h-8 w-8 rounded-xl bg-rose-500/12 hover:bg-rose-500/25 text-rose-400 flex items-center justify-center transition active:scale-95 disabled:opacity-40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="space-y-5">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Profil Akun</h1>
              <p className={`text-sm mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Pengaturan akun & preferensi aplikasi
              </p>
            </div>

            <div className={`rounded-[28px] border p-6 space-y-4 ${glassSurface}`}>
              <div className="flex items-center gap-3.5">
                <label
                  title="Upload Foto Profil"
                  className="relative h-14 w-14 rounded-2xl bg-[#D4F800] text-slate-950 font-extrabold text-xl flex items-center justify-center uppercase overflow-hidden cursor-pointer shrink-0 group"
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={`Foto ${username}`}
                      className="h-full w-full object-cover"
                      onError={() => setAvatarUrl(null)}
                    />
                  ) : (
                    <span>{username.slice(0, 2)}</span>
                  )}

                  <span className="absolute inset-0 bg-black/45 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                    <Camera className="w-4 h-4" />
                  </span>

                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingAvatar}
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </label>

                <div className="min-w-0 flex-1">
                  <p className="font-bold text-lg capitalize truncate">{username}</p>
                  <p className={`text-xs truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {userEmail}
                  </p>
                  <label className="inline-flex items-center gap-1 mt-1 text-[11px] font-bold text-[#D4F800] cursor-pointer hover:underline">
                    <Camera className="w-3 h-3" />
                    <span>{uploadingAvatar ? 'Mengupload foto...' : 'Upload Foto Profil'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingAvatar}
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="pt-2 space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setNewEmail(userEmail);
                    setShowEmailModal(true);
                  }}
                  className={`w-full rounded-2xl border px-4 py-3 text-sm font-semibold flex items-center justify-between transition ${
                    isDark
                      ? 'border-white/10 bg-white/5 hover:bg-white/10'
                      : 'border-slate-200 bg-white/70 hover:bg-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-[#D4F800]" />
                    <span>Ubah Email</span>
                  </span>
                  <span className={`text-xs truncate max-w-[140px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {userEmail}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setNewPassword('');
                    setConfirmPassword('');
                    setShowPasswordModal(true);
                  }}
                  className={`w-full rounded-2xl border px-4 py-3 text-sm font-semibold flex items-center justify-between transition ${
                    isDark
                      ? 'border-white/10 bg-white/5 hover:bg-white/10'
                      : 'border-slate-200 bg-white/70 hover:bg-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <KeyRound className="w-4 h-4 text-[#D4F800]" />
                    <span>Ubah Password</span>
                  </span>
                  <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    ••••••••
                  </span>
                </button>

                <button
                  type="button"
                  onClick={toggleTheme}
                  className={`w-full rounded-2xl border px-4 py-3 text-sm font-semibold flex items-center justify-between ${
                    isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-white/70'
                  }`}
                >
                  <span>Mode Tampilan</span>
                  <span className="text-xs font-bold uppercase px-2.5 py-1 rounded-full bg-[#D4F800] text-slate-950">
                    {isDark ? 'Dark' : 'Light'}
                  </span>
                </button>

                <a
                  href={feedbackMailto}
                  className={`w-full rounded-2xl border px-4 py-3 text-sm font-semibold flex items-center justify-between transition ${
                    isDark
                      ? 'border-white/10 bg-white/5 hover:bg-white/10'
                      : 'border-slate-200 bg-white/70 hover:bg-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <MessageSquarePlus className="w-4 h-4 text-[#D4F800]" />
                    <span>Saran & Masukan</span>
                  </span>
                  <span className={`inline-flex items-center gap-1 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    <span>Email</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </span>
                </a>

                <button
                  type="button"
                  onClick={() => supabase.auth.signOut()}
                  className="w-full rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 font-bold py-3 text-sm flex items-center justify-center gap-2 transition"
                >
                  <LogOut className="w-4 h-4" /> Keluar dari Akun
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* FLOATING LIQUID GLASS BOTTOM TAB BAR + TOMBOL "+" LIME TENGAH */}
      <div className="fixed bottom-5 inset-x-0 z-40 px-5 pointer-events-none">
        <div className="max-w-md mx-auto relative pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              if (wallets.length === 0) {
                setActiveTab('wallets');
                alert('Buat minimal 1 dompet dulu ya!');
              } else {
                setShowAddModal(true);
              }
            }}
            aria-label="Tambah Transaksi"
            className="absolute left-1/2 -translate-x-1/2 -top-6 z-10 h-16 w-16 rounded-full bg-[#D4F800] hover:scale-105 active:scale-95 text-slate-950 shadow-[0_12px_28px_rgba(212,248,0,0.45)] flex items-center justify-center transition-all"
          >
            <Plus className="w-7 h-7 stroke-[2.5]" />
          </button>

          <nav
            className={`rounded-[28px] backdrop-blur-2xl border px-4 py-2.5 flex items-center justify-between ${
              isDark
                ? 'bg-white/[0.08] border-white/[0.16] shadow-[0_20px_45px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.2)]'
                : 'bg-white/80 border-white/90 shadow-[0_15px_35px_rgba(15,23,42,0.1),inset_0_1px_1px_rgba(255,255,255,0.95)]'
            }`}
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                className={`h-11 w-12 rounded-2xl flex items-center justify-center transition ${
                  activeTab === 'dashboard'
                    ? isDark
                      ? 'bg-white/15 text-white'
                      : 'bg-slate-900/10 text-slate-950'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <LayoutGrid className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('wallets')}
                className={`h-11 w-12 rounded-2xl flex items-center justify-center transition ${
                  activeTab === 'wallets'
                    ? isDark
                      ? 'bg-white/15 text-white'
                      : 'bg-slate-900/10 text-slate-950'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Wallet className="w-5 h-5" />
              </button>
            </div>

            <div className="w-16" />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('transactions')}
                className={`h-11 w-12 rounded-2xl flex items-center justify-center transition ${
                  activeTab === 'transactions'
                    ? isDark
                      ? 'bg-white/15 text-white'
                      : 'bg-slate-900/10 text-slate-950'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <ArrowLeftRight className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`h-11 w-12 rounded-2xl flex items-center justify-center transition ${
                  activeTab === 'profile'
                    ? isDark
                      ? 'bg-white/15 text-white'
                      : 'bg-slate-900/10 text-slate-950'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <User className="w-5 h-5" />
              </button>
            </div>
          </nav>
        </div>
      </div>

      <InfoModal />

      {/* MODAL UBAH EMAIL */}
      {showEmailModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
          <div
            className={`w-full max-w-md rounded-[32px] border p-6 space-y-4 ${
              isDark
                ? 'bg-[#12151B]/95 backdrop-blur-2xl border-white/15 text-white'
                : 'bg-white/95 backdrop-blur-2xl border-white text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-lg">Ubah Email</h2>
              <button
                type="button"
                onClick={() => setShowEmailModal(false)}
                className="p-2 rounded-full hover:bg-slate-500/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateEmail} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-slate-400 ml-1">Alamat Email Baru</label>
                <input
                  type="email"
                  required
                  placeholder="nama@email.com"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className={`w-full mt-1 rounded-2xl border px-4 py-3 text-sm ${inputStyle}`}
                />
              </div>

              <button
                type="submit"
                disabled={savingEmail}
                className="w-full rounded-2xl bg-[#D4F800] hover:brightness-95 text-slate-950 font-extrabold py-3.5 text-sm shadow-md transition active:scale-[0.99]"
              >
                {savingEmail ? 'Menyimpan...' : 'Simpan Email'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL UBAH PASSWORD */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
          <div
            className={`w-full max-w-md rounded-[32px] border p-6 space-y-4 ${
              isDark
                ? 'bg-[#12151B]/95 backdrop-blur-2xl border-white/15 text-white'
                : 'bg-white/95 backdrop-blur-2xl border-white text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-lg">Ubah Password</h2>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="p-2 rounded-full hover:bg-slate-500/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdatePassword} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-slate-400 ml-1">Password Baru</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Minimal 6 karakter"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={`w-full mt-1 rounded-2xl border px-4 py-3 text-sm ${inputStyle}`}
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 ml-1">Konfirmasi Password Baru</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Ulangi password baru"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`w-full mt-1 rounded-2xl border px-4 py-3 text-sm ${inputStyle}`}
                />
              </div>

              <button
                type="submit"
                disabled={savingPassword}
                className="w-full rounded-2xl bg-[#D4F800] hover:brightness-95 text-slate-950 font-extrabold py-3.5 text-sm shadow-md transition active:scale-[0.99]"
              >
                {savingPassword ? 'Menyimpan...' : 'Simpan Password'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EDIT DOMPET */}
      {editingWallet && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
          <div
            className={`w-full max-w-md rounded-[32px] border p-6 space-y-4 ${
              isDark
                ? 'bg-[#12151B]/95 backdrop-blur-2xl border-white/15 text-white'
                : 'bg-white/95 backdrop-blur-2xl border-white text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-lg">Edit Dompet</h2>
              <button
                type="button"
                onClick={() => setEditingWallet(null)}
                className="p-2 rounded-full hover:bg-slate-500/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateWallet} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-slate-400 ml-1">Nama Dompet</label>
                <input
                  type="text"
                  required
                  value={editWalletName}
                  onChange={(e) => setEditWalletName(e.target.value)}
                  className={`w-full mt-1 rounded-2xl border px-4 py-3 text-sm ${inputStyle}`}
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 ml-1">Saldo Saat Ini</label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={editWalletBalance}
                  onChange={(e) => setEditWalletBalance(formatDots(e.target.value))}
                  className={`w-full mt-1 rounded-2xl border px-4 py-3 text-sm font-bold tabular-nums ${inputStyle}`}
                />
              </div>

              <button
                type="submit"
                disabled={updatingWallet}
                className="w-full rounded-2xl bg-[#D4F800] hover:brightness-95 text-slate-950 font-extrabold py-3.5 text-sm shadow-md transition active:scale-[0.99]"
              >
                {updatingWallet ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EDIT TRANSAKSI */}
      {editingTx && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
          <div
            className={`w-full max-w-md rounded-[32px] border p-6 space-y-4 ${
              isDark
                ? 'bg-[#12151B]/95 backdrop-blur-2xl border-white/15 text-white'
                : 'bg-white/95 backdrop-blur-2xl border-white text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-lg">
                Edit{' '}
                {editingTx.type === 'income'
                  ? 'Pemasukan'
                  : editingTx.type === 'transfer'
                  ? 'Transfer'
                  : 'Pengeluaran'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingTx(null)}
                className="p-2 rounded-full hover:bg-slate-500/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateTransaction} className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between mb-1.5 px-1">
                  <label className="text-xs font-semibold text-slate-400">
                    {editingTx.type === 'transfer' ? 'Dari Dompet' : 'Pilih Dompet'}
                  </label>
                  <span className="text-[11px] text-slate-500">{wallets.length} dompet</span>
                </div>

                <div className="max-h-36 overflow-y-auto space-y-2 pr-0.5">
                  {wallets.map((w) => {
                    const selected = editTxWalletId === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setEditTxWalletId(w.id)}
                        className={`w-full rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition ${
                          selected
                            ? 'border-[#D4F800] bg-[#D4F800]/12 shadow-[inset_0_0_0_1px_rgba(212,248,0,0.35)]'
                            : isDark
                            ? 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                            : 'border-slate-200/80 bg-white/70 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 transition ${
                              selected
                                ? 'bg-[#D4F800] text-slate-950'
                                : isDark
                                ? 'bg-white/10 text-slate-300'
                                : 'bg-slate-200/80 text-slate-700'
                            }`}
                          >
                            <Wallet className="w-4 h-4" />
                          </div>
                          <span className="font-bold text-sm truncate">{w.name}</span>
                        </div>

                        <span className="text-xs font-extrabold tabular-nums shrink-0 text-slate-300">
                          {formatIDR(Number(w.balance))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {editingTx.type === 'transfer' && (
                <div>
                  <label className="text-xs font-semibold text-slate-400 ml-1 block mb-1.5">
                    Ke Dompet Tujuan
                  </label>
                  <div className="max-h-32 overflow-y-auto space-y-2 pr-0.5">
                    {wallets.map((w) => {
                      const selected = editToWalletId === w.id;
                      const isSameSource = w.id === editTxWalletId;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          disabled={isSameSource}
                          onClick={() => setEditToWalletId(w.id)}
                          className={`w-full rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition ${
                            isSameSource
                              ? 'opacity-35 cursor-not-allowed border-white/5 bg-white/[0.02]'
                              : selected
                              ? 'border-sky-400 bg-sky-500/12 shadow-[inset_0_0_0_1px_rgba(56,189,248,0.35)]'
                              : isDark
                              ? 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                              : 'border-slate-200/80 bg-white/70 hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 transition ${
                                selected
                                  ? 'bg-sky-400 text-slate-950'
                                  : isDark
                                  ? 'bg-white/10 text-slate-300'
                                  : 'bg-slate-200/80 text-slate-700'
                              }`}
                            >
                              <Wallet className="w-4 h-4" />
                            </div>
                            <span className="font-bold text-sm truncate">{w.name}</span>
                          </div>

                          <span className="text-xs font-extrabold tabular-nums shrink-0 text-slate-300">
                            {formatIDR(Number(w.balance))}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <input
                type="text"
                inputMode="numeric"
                required
                placeholder="Nominal"
                value={editTxAmount}
                onChange={(e) => setEditTxAmount(formatDots(e.target.value))}
                className={`w-full rounded-2xl border px-4 py-3 text-sm font-bold tabular-nums ${inputStyle}`}
              />

              <input
                type="text"
                placeholder="Catatan"
                value={editTxNote}
                onChange={(e) => setEditTxNote(e.target.value)}
                className={`w-full rounded-2xl border px-4 py-3 text-sm ${inputStyle}`}
              />

              <button
                type="submit"
                disabled={updatingTx}
                className="w-full rounded-2xl bg-[#D4F800] hover:brightness-95 text-slate-950 font-extrabold py-3.5 text-sm shadow-md transition active:scale-[0.99]"
              >
                {updatingTx ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CATAT TRANSAKSI */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
          <div
            className={`w-full max-w-md rounded-[32px] border p-6 space-y-4 ${
              isDark
                ? 'bg-[#12151B]/90 backdrop-blur-2xl border-white/15 text-white'
                : 'bg-white/90 backdrop-blur-2xl border-white text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-lg">Catat Transaksi Baru</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-2 rounded-full hover:bg-slate-500/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              className={`grid grid-cols-3 gap-1 p-1 rounded-2xl ${
                isDark ? 'bg-white/5' : 'bg-slate-100'
              }`}
            >
              <button
                type="button"
                onClick={() => setTxType('expense')}
                className={`py-2 rounded-xl text-xs font-bold transition ${
                  txType === 'expense' ? 'bg-[#FF5A9D] text-white' : 'text-slate-500'
                }`}
              >
                Pengeluaran
              </button>
              <button
                type="button"
                onClick={() => setTxType('income')}
                className={`py-2 rounded-xl text-xs font-bold transition ${
                  txType === 'income' ? 'bg-[#D4F800] text-slate-950' : 'text-slate-500'
                }`}
              >
                Pemasukan
              </button>
              <button
                type="button"
                onClick={() => setTxType('transfer')}
                className={`py-2 rounded-xl text-xs font-bold transition ${
                  txType === 'transfer' ? 'bg-sky-500 text-white' : 'text-slate-500'
                }`}
              >
                Transfer
              </button>
            </div>

            <form onSubmit={handleAddTransaction} className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between mb-1.5 px-1">
                  <label className="text-xs font-semibold text-slate-400">
                    {txType === 'transfer' ? 'Dari Dompet' : 'Pilih Dompet'}
                  </label>
                  <span className="text-[11px] text-slate-500">{wallets.length} dompet</span>
                </div>

                <div className="max-h-40 overflow-y-auto space-y-2 pr-0.5">
                  {wallets.map((w) => {
                    const selected = txWalletId === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setTxWalletId(w.id)}
                        className={`w-full rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition ${
                          selected
                            ? 'border-[#D4F800] bg-[#D4F800]/12 shadow-[inset_0_0_0_1px_rgba(212,248,0,0.35)]'
                            : isDark
                            ? 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                            : 'border-slate-200/80 bg-white/70 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 transition ${
                              selected
                                ? 'bg-[#D4F800] text-slate-950'
                                : isDark
                                ? 'bg-white/10 text-slate-300'
                                : 'bg-slate-200/80 text-slate-700'
                            }`}
                          >
                            <Wallet className="w-4 h-4" />
                          </div>
                          <span className="font-bold text-sm truncate">{w.name}</span>
                        </div>

                        <span
                          className={`text-xs font-extrabold tabular-nums shrink-0 ${
                            selected
                              ? isDark
                                ? 'text-[#D4F800]'
                                : 'text-[#5A7200]'
                              : isDark
                              ? 'text-slate-300'
                              : 'text-slate-600'
                          }`}
                        >
                          {formatIDR(Number(w.balance))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {txType === 'transfer' && (
                <div>
                  <label className="text-xs font-semibold text-slate-400 ml-1 block mb-1.5">
                    Ke Dompet Tujuan
                  </label>
                  <div className="max-h-36 overflow-y-auto space-y-2 pr-0.5">
                    {wallets.map((w) => {
                      const selected = toWalletId === w.id;
                      const isSameSource = w.id === txWalletId;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          disabled={isSameSource}
                          onClick={() => setToWalletId(w.id)}
                          className={`w-full rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition ${
                            isSameSource
                              ? 'opacity-35 cursor-not-allowed border-white/5 bg-white/[0.02]'
                              : selected
                              ? 'border-sky-400 bg-sky-500/12 shadow-[inset_0_0_0_1px_rgba(56,189,248,0.35)]'
                              : isDark
                              ? 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                              : 'border-slate-200/80 bg-white/70 hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 transition ${
                                selected
                                  ? 'bg-sky-400 text-slate-950'
                                  : isDark
                                  ? 'bg-white/10 text-slate-300'
                                  : 'bg-slate-200/80 text-slate-700'
                              }`}
                            >
                              <Wallet className="w-4 h-4" />
                            </div>
                            <span className="font-bold text-sm truncate">{w.name}</span>
                          </div>

                          <span className="text-xs font-extrabold tabular-nums shrink-0 text-slate-300">
                            {formatIDR(Number(w.balance))}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <input
                type="text"
                inputMode="numeric"
                required
                placeholder="Nominal (contoh: 12.000)"
                value={txAmount}
                onChange={(e) => setTxAmount(formatDots(e.target.value))}
                className={`w-full rounded-2xl border px-4 py-3 text-sm font-bold tabular-nums ${inputStyle}`}
              />

              <input
                type="text"
                placeholder="Catatan (contoh: Naik ojek online)"
                value={txNote}
                onChange={(e) => setTxNote(e.target.value)}
                className={`w-full rounded-2xl border px-4 py-3 text-sm ${inputStyle}`}
              />

              <button
                type="submit"
                disabled={savingTx}
                className="w-full rounded-2xl bg-[#D4F800] hover:brightness-95 text-slate-950 font-extrabold py-3.5 text-sm shadow-md transition active:scale-[0.99]"
              >
                {savingTx ? 'Menyimpan...' : 'Simpan Transaksi'}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}