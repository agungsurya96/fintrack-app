import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// Fungsi tambah transaksi sekaligus update saldo dompet
export async function addTransaction(payload: {
  user_id: string;
  wallet_id: string;
  to_wallet_id?: string;
  category_id?: string;
  type: 'income' | 'expense' | 'transfer';
  amount: number;
  note: string;
  date: string;
}) {
  // 1. Simpan transaksi
  const { error: txError } = await supabase.from('transactions').insert([payload]);
  if (txError) throw txError;

  // 2. Ambil saldo dompet asal saat ini
  const { data: wallet } = await supabase
    .from('wallets')
    .select('balance')
    .eq('id', payload.wallet_id)
    .single();

  if (!wallet) return;

  let newBalance = Number(wallet.balance);
  if (payload.type === 'income') newBalance += payload.amount;
  if (payload.type === 'expense' || payload.type === 'transfer') newBalance -= payload.amount;

  // 3. Update saldo dompet asal
  await supabase.from('wallets').update({ balance: newBalance }).eq('id', payload.wallet_id);

  // 4. Jika transfer, tambah saldo dompet tujuan
  if (payload.type === 'transfer' && payload.to_wallet_id) {
    const { data: toWallet } = await supabase
      .from('wallets')
      .select('balance')
      .eq('id', payload.to_wallet_id)
      .single();

    if (toWallet) {
      await supabase
        .from('wallets')
        .update({ balance: Number(toWallet.balance) + payload.amount })
        .eq('id', payload.to_wallet_id);
    }
  }
}