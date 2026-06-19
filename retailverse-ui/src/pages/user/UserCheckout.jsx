import React, { useState } from 'react'
import { orderAPI, paymentAPI } from '../../api'

export default function UserCheckout({ session, cart, cartTotal, onRemove, onOrderPlaced }) {
  const [address, setAddress] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('card')
  const [step, setStep] = useState(1)   // 1=cart, 2=address, 3=payment, 4=done
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const placeOrder = async () => {
    setLoading(true)
    setError('')
    try {
      // Step 1: Create order
      const orderRes = await orderAPI.post('/orders', {
        user_id: session.userId,
        items: cart.map(i => ({ product_id: i.id, quantity: i.qty })),
        shipping_address: address,
      })
      const orderId = orderRes.data.order_id
      const totalAmount = orderRes.data.total_amount

      // Step 2: Process payment
      const payRes = await paymentAPI.post('/payments', {
        order_id: orderId,
        user_id: session.userId,
        amount: totalAmount,
        currency: 'USD',
        payment_method: paymentMethod,
        payment_details: { method: paymentMethod },
      })

      setResult({
        orderId,
        totalAmount,
        paymentStatus: payRes.data.status,
        transactionId: payRes.data.transaction_id,
        errorMessage: payRes.data.message,
      })
      setStep(4)
    } catch (err) {
      setError(err.response?.data?.detail || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const methods = [
    { id: 'card', label: 'Credit / Debit Card', icon: '💳' },
    { id: 'upi', label: 'UPI', icon: '📱' },
    { id: 'netbanking', label: 'Net Banking', icon: '🏦' },
    { id: 'wallet', label: 'Wallet', icon: '👛' },
  ]

  if (cart.length === 0 && step !== 4) {
    return (
      <div style={{ textAlign: 'center', padding: 60 }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🛒</div>
        <div style={{ fontSize: 16, fontWeight: 600, color: '#e2e8f0' }}>Your cart is empty</div>
        <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>Add products from the Shop tab</div>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: '#f1f5f9' }}>🛒 Checkout</h1>
      </div>

      {/* Step indicator */}
      {step < 4 && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 28 }}>
          {['Cart', 'Address', 'Payment'].map((s, i) => (
            <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%',
                background: step > i + 1
                  ? 'linear-gradient(135deg, #10b981, #059669)'
                  : step === i + 1
                    ? 'linear-gradient(135deg, #6366f1, #4f46e5)'
                    : '#1e293b',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 700, color: '#fff',
              }}>
                {step > i + 1 ? '✓' : i + 1}
              </div>
              <span style={{
                fontSize: 13, fontWeight: step === i + 1 ? 700 : 400,
                color: step === i + 1 ? '#a5b4fc' : '#475569',
              }}>{s}</span>
              {i < 2 && <div style={{ width: 24, height: 2, background: '#1e293b' }} />}
            </div>
          ))}
        </div>
      )}

      {error && (
        <div style={{
          background: '#3a1e1e', border: '1px solid #991b1b',
          borderRadius: 10, padding: '12px 16px', marginBottom: 20, color: '#f87171', fontSize: 14,
        }}>❌ {error}</div>
      )}

      {/* Step 1: Cart review */}
      {step === 1 && (
        <div style={{ background: '#1e1e3a', border: '1px solid #2d2d4e', borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #2d2d4e', fontSize: 14, fontWeight: 700, color: '#94a3b8' }}>
            Order Summary
          </div>
          {cart.map(item => (
            <div key={item.id} style={{
              padding: '14px 20px', borderBottom: '1px solid #1a1a2e',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#e2e8f0' }}>{item.name}</div>
                <div style={{ fontSize: 12, color: '#64748b' }}>qty: {item.qty} × ${item.price?.toFixed(2)}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 15, fontWeight: 700, color: '#34d399' }}>
                  ${(item.price * item.qty).toFixed(2)}
                </span>
                <button onClick={() => onRemove(item.id)} style={{
                  background: 'transparent', border: '1px solid #7f1d1d',
                  color: '#f87171', borderRadius: 6, padding: '4px 8px',
                  fontSize: 11, cursor: 'pointer', fontFamily: 'Inter',
                }}>✕</button>
              </div>
            </div>
          ))}
          <div style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 16, fontWeight: 700, color: '#e2e8f0' }}>Total</span>
            <span style={{ fontSize: 24, fontWeight: 800, color: '#34d399' }}>${cartTotal.toFixed(2)}</span>
          </div>
          <div style={{ padding: '0 20px 20px' }}>
            <button onClick={() => setStep(2)} style={primaryBtn}>Continue to Address →</button>
          </div>
        </div>
      )}

      {/* Step 2: Shipping address */}
      {step === 2 && (
        <div style={{ background: '#1e1e3a', border: '1px solid #2d2d4e', borderRadius: 16, padding: 24 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#94a3b8', marginBottom: 20 }}>
            📍 Shipping Address
          </div>
          <textarea
            value={address}
            onChange={e => setAddress(e.target.value)}
            placeholder="Enter your full shipping address..."
            rows={4}
            style={{
              width: '100%', background: '#0f0f1a',
              border: '1px solid #2d2d4e', borderRadius: 8,
              padding: '12px 14px', color: '#e2e8f0', fontSize: 14,
              fontFamily: 'Inter, sans-serif', outline: 'none', resize: 'vertical',
              boxSizing: 'border-box',
            }}
          />
          <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
            <button onClick={() => setStep(1)} style={secondaryBtn}>← Back</button>
            <button onClick={() => address.trim() && setStep(3)} style={{
              ...primaryBtn, opacity: address.trim() ? 1 : 0.5,
              cursor: address.trim() ? 'pointer' : 'not-allowed',
            }}>Continue to Payment →</button>
          </div>
        </div>
      )}

      {/* Step 3: Payment */}
      {step === 3 && (
        <div style={{ background: '#1e1e3a', border: '1px solid #2d2d4e', borderRadius: 16, padding: 24 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#94a3b8', marginBottom: 20 }}>
            💳 Payment Method
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
            {methods.map(m => (
              <button key={m.id} onClick={() => setPaymentMethod(m.id)} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '14px 16px',
                background: paymentMethod === m.id ? 'rgba(99,102,241,0.15)' : '#0f0f1a',
                border: `2px solid ${paymentMethod === m.id ? '#6366f1' : '#2d2d4e'}`,
                borderRadius: 10, color: '#e2e8f0',
                fontSize: 14, fontWeight: paymentMethod === m.id ? 700 : 400,
                cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                textAlign: 'left',
              }}>
                <span style={{ fontSize: 20 }}>{m.icon}</span>
                {m.label}
                {paymentMethod === m.id && (
                  <span style={{ marginLeft: 'auto', color: '#6366f1', fontSize: 16 }}>✓</span>
                )}
              </button>
            ))}
          </div>

          {/* Order summary */}
          <div style={{ background: '#0f0f1a', borderRadius: 10, padding: '14px 16px', marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#64748b', marginBottom: 8 }}>
              <span>{cart.length} item(s)</span>
              <span>${cartTotal.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 800, color: '#34d399' }}>
              <span>Total to pay</span>
              <span>${cartTotal.toFixed(2)}</span>
            </div>
          </div>

          <div style={{ fontSize: 11, color: '#475569', marginBottom: 16, padding: '8px 12px', background: '#0f0f1a', borderRadius: 8 }}>
            ⚠️ Payments have a 10% simulated gateway failure rate (realistic demo)
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <button onClick={() => setStep(2)} style={secondaryBtn}>← Back</button>
            <button onClick={placeOrder} disabled={loading} style={{
              ...primaryBtn, background: loading ? '#374151' : 'linear-gradient(135deg, #10b981, #059669)',
              cursor: loading ? 'not-allowed' : 'pointer',
            }}>
              {loading ? '⏳ Processing...' : `Pay $${cartTotal.toFixed(2)}`}
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Result */}
      {step === 4 && result && (
        <div style={{
          background: '#1e1e3a', border: `1px solid ${result.paymentStatus === 'success' ? '#065f46' : '#991b1b'}`,
          borderRadius: 16, padding: 40, textAlign: 'center',
        }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>
            {result.paymentStatus === 'success' ? '🎉' : '⚠️'}
          </div>
          <div style={{
            fontSize: 22, fontWeight: 800,
            color: result.paymentStatus === 'success' ? '#34d399' : '#fbbf24',
            marginBottom: 8,
          }}>
            {result.paymentStatus === 'success' ? 'Order Placed!' : 'Payment Failed'}
          </div>
          {result.paymentStatus === 'success' ? (
            <>
              <div style={{ fontSize: 14, color: '#94a3b8', marginBottom: 4 }}>
                Order ID: <span style={{ fontFamily: 'monospace', color: '#a5b4fc' }}>#{result.orderId}</span>
              </div>
              <div style={{ fontSize: 14, color: '#94a3b8', marginBottom: 4 }}>
                Amount: <span style={{ color: '#34d399', fontWeight: 700 }}>${result.totalAmount}</span>
              </div>
              <div style={{ fontSize: 13, color: '#64748b' }}>
                TXN: <span style={{ fontFamily: 'monospace' }}>{result.transactionId}</span>
              </div>
            </>
          ) : (
            <div style={{ fontSize: 14, color: '#fbbf24', marginBottom: 4 }}>
              {result.errorMessage} — Please try again.
            </div>
          )}
          <button
            onClick={() => onOrderPlaced(result.orderId)}
            style={{ ...primaryBtn, marginTop: 24, display: 'inline-block', width: 'auto', padding: '12px 32px' }}>
            View My Orders →
          </button>
        </div>
      )}
    </div>
  )
}

const primaryBtn = {
  flex: 1, padding: '12px', width: '100%',
  background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
  border: 'none', borderRadius: 10, color: '#fff',
  fontSize: 14, fontWeight: 700, cursor: 'pointer',
  fontFamily: 'Inter, sans-serif',
}

const secondaryBtn = {
  padding: '12px 20px',
  background: 'transparent', border: '1px solid #2d2d4e',
  borderRadius: 10, color: '#94a3b8',
  fontSize: 14, cursor: 'pointer', fontFamily: 'Inter, sans-serif',
}
