import React, { useEffect, useState } from 'react'
import { orderAPI, paymentAPI } from '../../api'
import { Badge } from '../../components/Card'

export default function UserOrders({ session }) {
  const [orders, setOrders] = useState([])
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)

  useEffect(() => {
    async function load() {
      try {
        const [o, p] = await Promise.all([
          orderAPI.get(`/orders/user/${session.userId}`),
          paymentAPI.get(`/payments?user_id=${session.userId}`),
        ])
        setOrders(o.data.orders || [])
        setPayments(p.data.payments || [])
      } catch { }
      finally { setLoading(false) }
    }
    load()
  }, [session.userId])

  const getPaymentForOrder = (orderId) =>
    payments.find(p => p.order_id === orderId)

  const statusSteps = ['pending', 'confirmed', 'processing', 'shipped', 'delivered']

  const stepIndex = (status) => statusSteps.indexOf(status)

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: '#f1f5f9' }}>📋 My Orders</h1>
        <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>
          {orders.length} order(s) placed
        </p>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#475569' }}>Loading your orders...</div>
      ) : orders.length === 0 ? (
        <div style={{
          background: '#1e1e3a', border: '1px solid #2d2d4e',
          borderRadius: 16, padding: 60, textAlign: 'center',
        }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🛒</div>
          <div style={{ fontSize: 16, fontWeight: 600, color: '#e2e8f0' }}>No orders yet</div>
          <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
            Head to the Shop tab to place your first order
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {orders.map(order => {
            const payment = getPaymentForOrder(order.id)
            const isExpanded = expanded === order.id
            const currentStep = stepIndex(order.status)

            return (
              <div key={order.id} style={{
                background: 'linear-gradient(135deg, #1e1e3a, #1a1a2e)',
                border: '1px solid #2d2d4e',
                borderRadius: 16,
                overflow: 'hidden',
              }}>
                {/* Order header */}
                <div
                  style={{ padding: '20px 24px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                  onClick={() => setExpanded(isExpanded ? null : order.id)}
                >
                  <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>Order ID</div>
                      <div style={{ fontFamily: 'monospace', fontSize: 13, color: '#a5b4fc', marginTop: 2 }}>#{order.id}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>Total</div>
                      <div style={{ fontSize: 18, fontWeight: 800, color: '#34d399', marginTop: 2 }}>${order.total_amount}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>Status</div>
                      <div style={{ marginTop: 4 }}><Badge status={order.status} /></div>
                    </div>
                    {payment && (
                      <div>
                        <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>Payment</div>
                        <div style={{ marginTop: 4 }}><Badge status={payment.status} /></div>
                      </div>
                    )}
                  </div>
                  <div style={{ color: '#475569', fontSize: 18 }}>{isExpanded ? '▲' : '▼'}</div>
                </div>

                {/* Progress tracker */}
                {order.status !== 'cancelled' && (
                  <div style={{ padding: '0 24px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
                      {statusSteps.map((step, i) => (
                        <React.Fragment key={step}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                            <div style={{
                              width: 28, height: 28, borderRadius: '50%',
                              background: i <= currentStep
                                ? 'linear-gradient(135deg, #6366f1, #4f46e5)'
                                : '#1e293b',
                              border: `2px solid ${i <= currentStep ? '#6366f1' : '#334155'}`,
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: 12, fontWeight: 700,
                              color: i <= currentStep ? '#fff' : '#475569',
                            }}>
                              {i < currentStep ? '✓' : i + 1}
                            </div>
                            <div style={{
                              fontSize: 9, marginTop: 4, textTransform: 'uppercase',
                              fontWeight: 600, letterSpacing: 0.3,
                              color: i <= currentStep ? '#a5b4fc' : '#475569',
                              textAlign: 'center',
                            }}>{step}</div>
                          </div>
                          {i < statusSteps.length - 1 && (
                            <div style={{
                              flex: 2, height: 2, marginBottom: 18,
                              background: i < currentStep ? '#6366f1' : '#1e293b',
                            }} />
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                )}

                {/* Expanded details */}
                {isExpanded && (
                  <div style={{ borderTop: '1px solid #1e293b', padding: '16px 24px', background: '#13132a' }}>
                    <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 12 }}>
                      <strong style={{ color: '#a5b4fc' }}>📦 Items:</strong>
                    </div>
                    {order.items?.map((item, i) => (
                      <div key={i} style={{
                        display: 'flex', justifyContent: 'space-between',
                        padding: '8px 0', borderBottom: '1px solid #1e293b',
                        fontSize: 13, color: '#94a3b8',
                      }}>
                        <span>{item.product_name} × {item.quantity}</span>
                        <span style={{ color: '#34d399', fontWeight: 600 }}>${item.item_total?.toFixed(2)}</span>
                      </div>
                    ))}
                    <div style={{ marginTop: 12, fontSize: 12, color: '#64748b' }}>
                      📍 <strong>Ship to:</strong> {order.shipping_address}
                    </div>
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                      📅 <strong>Placed:</strong> {new Date(order.created_at * 1000).toLocaleString()}
                    </div>
                    {payment && (
                      <div style={{ marginTop: 8, fontSize: 12, color: '#64748b' }}>
                        💳 <strong>Payment:</strong>{' '}
                        <span style={{ color: payment.status === 'success' ? '#34d399' : '#f87171', fontWeight: 600 }}>
                          {payment.status} via {payment.payment_method}
                        </span>
                        {payment.transaction_id && (
                          <span style={{ color: '#475569' }}> · TXN: {payment.transaction_id}</span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
