'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/navigation'

interface Product {
  id: number
  product_name: string
  price: number
  stock: number
  category_id: number
}

interface CartItem extends Product {
  quantity: number
}

export default function POSPage() {
  const [loading, setLoading] = useState(true)
  const [products, setProducts] = useState<Product[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [userEmail, setUserEmail] = useState('')
  const router = useRouter()

  useEffect(() => {
    checkUser()
    fetchProducts()
  }, [])

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      router.push('/login')
      return
    }

    setUserEmail(user.email || '')
  }

  const fetchProducts = async () => {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('product_name')

    if (error) {
      console.error('Error fetching products:', error)
    } else {
      setProducts(data || [])
    }
    setLoading(false)
  }

  const addToCart = (product: Product) => {
    const existingItem = cart.find(item => item.id === product.id)
    
    if (existingItem) {
      if (existingItem.quantity < product.stock) {
        setCart(cart.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        ))
      } else {
        alert('Stok tidak mencukupi!')
      }
    } else {
      setCart([...cart, { ...product, quantity: 1 }])
    }
  }

  const removeFromCart = (productId: number) => {
    setCart(cart.filter(item => item.id !== productId))
  }

  const updateQuantity = (productId: number, quantity: number) => {
    const product = products.find(p => p.id === productId)
    if (product && quantity > 0 && quantity <= product.stock) {
      setCart(cart.map(item =>
        item.id === productId ? { ...item, quantity } : item
      ))
    }
  }

  const getTotalPrice = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0)
  }

  const handleCheckout = async () => {
    if (cart.length === 0) {
      alert('Keranjang kosong!')
      return
    }

    const totalPrice = getTotalPrice()
    
    try {
      // 1. Buat transaksi
      const { data: transaction, error: transactionError } = await supabase
        .from('transactions')
        .insert({
          total_price: totalPrice,
          cashier_name: userEmail
        })
        .select()
        .single()

      if (transactionError) throw transactionError

      // 2. Buat detail transaksi & update stok
      for (const item of cart) {
        // Insert detail transaksi
        await supabase.from('transaction_details').insert({
          transaction_id: transaction.id,
          product_id: item.id,
          quantity: item.quantity,
          subtotal: item.price * item.quantity
        })

        // Update stok produk
        const newStock = item.stock - item.quantity
        await supabase
          .from('products')
          .update({ stock: newStock })
          .eq('id', item.id)
      }

      alert('Transaksi berhasil!')
      setCart([])
      fetchProducts() // Refresh produk
    } catch (error: any) {
      console.error('Checkout error:', error)
      alert('Terjadi kesalahan: ' + error.message)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const filteredProducts = products.filter(product =>
    product.product_name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-800">🛒 POS - Kasir</h1>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-gray-600">{userEmail}</span>
              <button
                onClick={handleLogout}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Kolom Kiri: Produk */}
          <div className="lg:col-span-2">
            {/* Search */}
            <div className="mb-4">
              <input
                type="text"
                placeholder="Cari produk..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Product Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {filteredProducts.map(product => (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  disabled={product.stock === 0}
                  className={`p-4 rounded-lg border text-left transition ${
                    product.stock === 0
                      ? 'bg-gray-200 cursor-not-allowed'
                      : 'bg-white hover:shadow-lg hover:border-blue-500'
                  }`}
                >
                  <h3 className="font-bold text-gray-800 mb-1">{product.product_name}</h3>
                  <p className="text-blue-600 font-semibold">Rp {product.price.toLocaleString()}</p>
                  <p className={`text-sm ${product.stock === 0 ? 'text-red-500' : 'text-gray-500'}`}>
                    Stok: {product.stock}
                  </p>
                </button>
              ))}
            </div>

            {filteredProducts.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                Tidak ada produk tersedia
              </div>
            )}
          </div>

          {/* Kolom Kanan: Keranjang */}
          <div className="bg-white p-6 rounded-xl shadow-sm border">
            <h2 className="text-xl font-bold mb-4">🛒 Keranjang</h2>
            
            {cart.length === 0 ? (
              <p className="text-gray-500 text-center py-8">Keranjang kosong</p>
            ) : (
              <>
                <div className="space-y-3 mb-4 max-h-96 overflow-y-auto">
                  {cart.map(item => (
                    <div key={item.id} className="flex justify-between items-center border-b pb-2">
                      <div className="flex-1">
                        <p className="font-semibold text-sm">{item.product_name}</p>
                        <p className="text-gray-600 text-xs">Rp {item.price.toLocaleString()}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="w-6 h-6 bg-gray-200 rounded hover:bg-gray-300"
                        >
                          -
                        </button>
                        <span className="w-8 text-center">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="w-6 h-6 bg-gray-200 rounded hover:bg-gray-300"
                        >
                          +
                        </button>
                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="ml-2 text-red-500 hover:text-red-700"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-4">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-lg font-bold">Total:</span>
                    <span className="text-2xl font-bold text-blue-600">
                      Rp {getTotalPrice().toLocaleString()}
                    </span>
                  </div>

                  <button
                    onClick={handleCheckout}
                    className="w-full bg-green-600 text-white py-3 rounded-lg font-bold hover:bg-green-700 transition"
                  >
                    💳 Checkout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}