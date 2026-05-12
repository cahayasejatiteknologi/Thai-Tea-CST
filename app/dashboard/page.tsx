'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/navigation'

export default function DashboardPage() {
  const router = useRouter()
  const [userEmail, setUserEmail] = useState('')
  const [loading, setLoading] = useState(true)
  
  const [stats, setStats] = useState({
    sales: 0,
    transactions: 0,
    avgOrder: 0,
    topProduct: '-'
  })
  const [recentTransactions, setRecentTransactions] = useState<any[]>([])

  useEffect(() => {
    checkUser()
    fetchDashboardData()
  }, [])

  const checkUser = async () => {
    const authResult = await supabase.auth.getUser()
    const user = authResult.data?.user
    
    if (!user) {
      router.push('/login')
      return
    }
    setUserEmail(user.email || '')
  }

  const fetchDashboardData = async () => {
    const result = await supabase
      .from('transactions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5)

    if (result.data && !result.error) {
      const transactionsData = result.data
      const totalSales = transactionsData.reduce((sum: number, t: any) => sum + t.total_price, 0)
      const avgOrder = transactionsData.length > 0 ? totalSales / transactionsData.length : 0

      setStats({
        sales: totalSales,
        transactions: transactionsData.length,
        avgOrder: avgOrder,
        topProduct: 'Thai Tea Original'
      })
      setRecentTransactions(transactionsData)
    }
    setLoading(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-xl font-semibold text-gray-600 animate-pulse">Memuat Dashboard...</div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-gray-100">
      <aside className="w-64 bg-slate-900 text-white flex flex-col fixed h-full z-10">
        <div className="p-6 text-center border-b border-slate-700">
          <div className="text-4xl mb-2">🧋</div>
          <h1 className="text-xl font-bold text-orange-500">CST SYSTEM</h1>
          <p className="text-xs text-gray-400">Admin Dashboard</p>
        </div>

        <nav className="flex-1 py-4">
          <ul className="space-y-1">
            <li>
              <a href="/dashboard" className="flex items-center px-6 py-3 bg-slate-800 text-orange-500 border-l-4 border-orange-500">
                <span className="mr-3">📊</span> Dashboard
              </a>
            </li>
            <li>
              <a href="/products" className="flex items-center px-6 py-3 text-gray-400 hover:bg-slate-800 hover:text-white transition">
                <span className="mr-3">📦</span> Manajemen Stok
              </a>
            </li>
            <li>
              <a href="/pos" className="flex items-center px-6 py-3 text-gray-400 hover:bg-slate-800 hover:text-white transition">
                <span className="mr-3">🛒</span> Kasir POS
              </a>
            </li>
          </ul>
        </nav>

        <div className="p-4 border-t border-slate-700">
          <p className="text-sm font-semibold truncate">{userEmail}</p>
          <p className="text-xs text-gray-500 mb-3">Administrator</p>
          <button 
            onClick={handleLogout}
            className="w-full py-2 bg-red-600 hover:bg-red-700 rounded text-sm font-semibold transition"
          >
            🚪 Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 ml-64 p-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Dashboard Bisnis</h2>
            <p className="text-sm text-gray-500">Admin / Dashboard</p>
          </div>
          <button 
            onClick={fetchDashboardData}
            className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm hover:bg-orange-600 transition shadow"
          >
            🔄 Segarkan
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow-sm border-l-4 border-orange-500 p-5">
            <h3 className="text-xs font-bold text-gray-500 uppercase mb-1">Penjualan Hari Ini</h3>
            <p className="text-2xl font-bold text-gray-800">{formatCurrency(stats.sales)}</p>
          </div>

          <div className="bg-white rounded-lg shadow-sm border-l-4 border-green-500 p-5">
            <h3 className="text-xs font-bold text-gray-500 uppercase mb-1">Total Transaksi</h3>
            <p className="text-2xl font-bold text-gray-800">{stats.transactions}</p>
          </div>

          <div className="bg-white rounded-lg shadow-sm border-l-4 border-blue-500 p-5">
            <h3 className="text-xs font-bold text-gray-500 uppercase mb-1">Rata-rata/Order</h3>
            <p className="text-2xl font-bold text-gray-800">{formatCurrency(stats.avgOrder)}</p>
          </div>

          <div className="bg-white rounded-lg shadow-sm border-l-4 border-yellow-500 p-5">
            <h3 className="text-xs font-bold text-gray-500 uppercase mb-1">Produk Terlaris</h3>
            <p className="text-xl font-bold text-gray-800 truncate">{stats.topProduct}</p>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-sm font-bold text-gray-700 mb-4">🕒 5 Transaksi Terakhir</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-gray-500">
              <thead className="text-xs text-gray-700 uppercase bg-gray-100">
                <tr>
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3">Kasir</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.length > 0 ? recentTransactions.map((tx: any) => (
                  <tr key={tx.id} className="bg-white border-b hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {new Date(tx.created_at).toLocaleString('id-ID')}
                    </td>
                    <td className="px-4 py-3">{tx.cashier_name || 'Unknown'}</td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-800">
                      {formatCurrency(tx.total_price)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded">
                        Selesai
                      </span>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-gray-400">
                      Belum ada transaksi.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </main>
    </div>
  )
}