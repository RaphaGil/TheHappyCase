'use client';

import React, { useState, useMemo } from 'react';
import { getApiUrl } from '../../utils/apiConfig';
import { getOrderDisplayId } from '../../utils/paymentsucess/helpers';
import { getColorName } from '../../utils/createyours/helpers';
import { normalizeImagePath } from '../../utils/imagePath';
import AirplaneLoading from '../Shared/AirplaneLoading';
import { TRACKING_CARRIERS, getCarrierTrackingUrl, isDefaultTrackingUrl } from '../../utils/trackingCarriers';

const getOrderCustomerDisplayName = (order) => {
  const first = String(order?.metadata?.customer_first_name || '').trim();
  const surname = String(order?.metadata?.customer_surname || '').trim();
  const composed = [first, surname].filter(Boolean).join(' ').trim();
  if (composed) return composed;

  const stored = String(order?.customer_name || '').trim();
  if (stored && surname && !stored.toLowerCase().endsWith(surname.toLowerCase())) {
    return `${stored} ${surname}`.trim();
  }

  return stored || order?.shipping_address?.name || order?.customer_email || 'N/A';
};

const OrdersTab = ({ orders, loadingOrders, ordersError, onRefresh }) => {
  const [expandedOrder, setExpandedOrder] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all'); // 'all' | 'succeeded' | 'dispatched' | 'refunded'
  const [updatingOrders, setUpdatingOrders] = useState(new Set());
  const [dispatchModal, setDispatchModal] = useState(null); // { orderId, currentDispatched }
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingLink, setTrackingLink] = useState('');
  const [trackingCarrier, setTrackingCarrier] = useState('');

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatCurrency = (amount, currency = 'gbp') => {
    if (!amount && amount !== 0) return 'N/A';
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amount);
  };

  const toggleOrder = (orderId) => {
    setExpandedOrder(expandedOrder === orderId ? null : orderId);
  };

  const handleDispatchedToggle = (orderId, currentDispatched) => {
    const order = orders.find(o => o.order_id === orderId);
    // If dispatching (turning on) or editing, show modal to enter/edit tracking info
    if (!currentDispatched) {
      const existingCarrier = order?.tracking?.carrier || order?.metadata?.carrier || 'EVRI';
      const existingNumber = order?.tracking?.tracking_number || '';
      setTrackingNumber(existingNumber);
      setTrackingCarrier(existingCarrier);
      setTrackingLink(
        order?.tracking?.tracking_link ||
          order?.metadata?.tracking_link ||
          getCarrierTrackingUrl(existingCarrier, existingNumber)
      );
      setDispatchModal({ orderId, currentDispatched });
    } else {
      // If undispatching (turning off), show confirmation or update directly
      if (window.confirm('Are you sure you want to mark this order as not dispatched? This will clear tracking information.')) {
        handleDispatchedUpdate(orderId, false, '', '', '');
      }
    }
  };

  const handleEditTracking = (orderId) => {
    const order = orders.find(o => o.order_id === orderId);
    const existingCarrier = order?.tracking?.carrier || order?.metadata?.carrier || 'EVRI';
    const existingNumber = order?.tracking?.tracking_number || '';
    setTrackingNumber(existingNumber);
    setTrackingCarrier(existingCarrier);
    setTrackingLink(
      order?.tracking?.tracking_link ||
        order?.metadata?.tracking_link ||
        getCarrierTrackingUrl(existingCarrier, existingNumber)
    );
    setDispatchModal({ orderId, currentDispatched: isDispatched(order) });
  };

  const handleDispatchedUpdate = async (orderId, dispatched, trackingNumber, trackingLink, carrier) => {
    setUpdatingOrders(prev => new Set(prev).add(orderId));

    try {
      const apiUrl = getApiUrl(`/api/orders/${orderId}/dispatched`);
      console.log('Updating dispatched status:', { 
        orderId, 
        dispatched, 
        tracking_number: trackingNumber,
        tracking_link: trackingLink,
        carrier,
        apiUrl 
      });

      // Always send tracking fields (even if empty) so server can handle them properly
      const requestBody = {
        dispatched,
        tracking_number: trackingNumber ? trackingNumber.trim() : '',
        tracking_link: trackingLink ? trackingLink.trim() : '',
        carrier: carrier ? String(carrier).trim() : ''
      };

      console.log('📤 Sending dispatch update:', requestBody);

      const response = await fetch(apiUrl, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      // Check if response is HTML (404 page from dev server) instead of JSON
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('text/html')) {
        throw new Error('Orders API unavailable. Please try again later.');
      }

      if (!response.ok) {
        let errorMessage = 'Failed to update dispatched status';
        try {
          const error = await response.json();
          errorMessage = error.message || error.error || errorMessage;
        } catch (e) {
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      console.log('✅ Dispatched status updated:', data);

      // Show feedback about tracking email (only when we just dispatched)
      if (data.dispatchEmailSent) {
        alert('Order marked as dispatched. Tracking email with tracking info sent to the customer.');
      } else if (data.dispatchEmailError) {
        alert(`Order marked as dispatched, but the tracking email could not be sent: ${data.dispatchEmailError}. Check Netlify function logs and RESEND_API_KEY.`);
      }
      
      // Close modal and reset form
      setDispatchModal(null);
      setTrackingNumber('');
      setTrackingLink('');
      setTrackingCarrier('');
      
      // Update local orders state
      if (onRefresh) {
        onRefresh();
      }
    } catch (error) {
      console.error('Error updating dispatched status:', error);
      const errorMsg = error.message || 'Failed to update dispatched status. Make sure the backend server is running.';
      alert(`Failed to update dispatched status: ${errorMsg}`);
    } finally {
      setUpdatingOrders(prev => {
        const next = new Set(prev);
        next.delete(orderId);
        return next;
      });
    }
  };

  const handleCarrierChange = (carrier) => {
    setTrackingCarrier(carrier);
    if (!trackingLink || isDefaultTrackingUrl(trackingLink)) {
      setTrackingLink(getCarrierTrackingUrl(carrier, trackingNumber));
    }
  };

  const handleTrackingNumberChange = (value) => {
    setTrackingNumber(value);
    if (!trackingLink || isDefaultTrackingUrl(trackingLink)) {
      setTrackingLink(getCarrierTrackingUrl(trackingCarrier, value));
    }
  };

  const handleDispatchSubmit = () => {
    if (dispatchModal) {
      const carrier = trackingCarrier || 'EVRI';
      handleDispatchedUpdate(
        dispatchModal.orderId,
        true,
        trackingNumber,
        trackingLink || getCarrierTrackingUrl(carrier, trackingNumber),
        carrier
      );
    }
  };

  const isDispatched = (order) => {
    return order.metadata?.dispatched === true;
  };

  const isRefunded = (order) => {
    return order.metadata?.refunded === true || order.status === 'refunded';
  };

  const handleRefundedUpdate = async (orderId, refunded) => {
    setUpdatingOrders((prev) => new Set(prev).add(orderId));

    try {
      const apiUrl = getApiUrl(`/api/orders/${orderId}/refunded`);

      const requestBody = {
        refunded,
      };

      const response = await fetch(apiUrl, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('text/html')) {
        throw new Error('Orders API unavailable. Please try again later.');
      }

      if (!response.ok) {
        let errorMessage = refunded ? 'Failed to mark as refunded' : 'Failed to unmark refunded';
        try {
          const error = await response.json();
          errorMessage = error.message || error.error || errorMessage;
        } catch (e) {
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      if (data?.refunded) {
        alert('Order marked as refunded.');
      } else if (data?.refunded === false) {
        alert('Order marked as not refunded.');
      }

      if (onRefresh) {
        onRefresh();
      }
    } catch (error) {
      console.error('Error updating refunded status:', error);
      const errorMsg = error.message || 'Failed to update refunded status. Make sure the backend server is running.';
      alert(`Failed to update refunded status: ${errorMsg}`);
    } finally {
      setUpdatingOrders((prev) => {
        const next = new Set(prev);
        next.delete(orderId);
        return next;
      });
    }
  };

  const handleRefundedToggle = (orderId, currentRefunded) => {
    if (!currentRefunded) {
      handleRefundedUpdate(orderId, true);
      return;
    }

    if (window.confirm('Are you sure you want to mark this order as not refunded?')) {
      handleRefundedUpdate(orderId, false);
    }
  };

  // Get unique months/years from orders
  const availableMonths = useMemo(() => {
    if (!orders || orders.length === 0) return [];
    
    const monthMap = new Map();
    orders.forEach(order => {
      if (order.order_date) {
        const date = new Date(order.order_date);
        const year = date.getFullYear();
        const month = date.getMonth();
        const key = `${year}-${String(month + 1).padStart(2, '0')}`;
        const label = date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
        
        if (!monthMap.has(key)) {
          monthMap.set(key, { key, label, year, month });
        }
      }
    });
    
    // Sort by date (newest first)
    return Array.from(monthMap.values()).sort((a, b) => {
      if (a.year !== b.year) return b.year - a.year;
      return b.month - a.month;
    });
  }, [orders]);

  // Filter orders by selected month and status
  const filteredOrders = useMemo(() => {
    let result = orders;

    // Filter by month
    if (selectedMonth !== 'all') {
      const [year, month] = selectedMonth.split('-').map(Number);
      result = result.filter(order => {
        if (!order.order_date) return false;
        const date = new Date(order.order_date);
        return date.getFullYear() === year && date.getMonth() === month - 1;
      });
    }

    // Filter by status (succeeded = not dispatched/refunded, dispatched = dispatched, refunded = refunded)
    if (selectedStatus === 'succeeded') {
      result = result.filter(order => order.metadata?.dispatched !== true && !isRefunded(order));
    } else if (selectedStatus === 'dispatched') {
      result = result.filter(order => order.metadata?.dispatched === true && !isRefunded(order));
    } else if (selectedStatus === 'refunded') {
      result = result.filter(order => isRefunded(order));
    }

    return result;
  }, [orders, selectedMonth, selectedStatus]);

  // Calculate totals for filtered orders
  const filteredTotal = useMemo(() => {
    return filteredOrders.reduce((sum, order) => sum + (order.total_amount || 0), 0);
  }, [filteredOrders]);

  if (loadingOrders) {
    return (
      <div className="bg-white border rounded-lg p-8 text-center">
        <div className="flex justify-center mb-4">
          <AirplaneLoading size="sm" />
        </div>
        <p className="text-gray-600">Loading orders...</p>
      </div>
    );
  }

  if (ordersError) {
    return (
      <div className="bg-white border rounded-lg p-6">
        <div className="bg-red-50 border border-red-200 rounded p-4">
          <p className="text-red-800 font-medium">Error loading orders</p>
          <p className="text-red-600 text-sm mt-1">{ordersError}</p>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="mt-3 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 text-sm"
            >
              Retry
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <div className="bg-white border rounded-lg p-8 text-center">
        <p className="text-gray-600">No orders found.</p>
        {onRefresh && (
          <button
            onClick={onRefresh}
            className="mt-4 px-4 py-2 bg-gray-900 text-white rounded hover:bg-gray-800"
          >
            Refresh
          </button>
        )}
      </div>
    );
  }

  if (filteredOrders.length === 0 && (selectedMonth !== 'all' || selectedStatus !== 'all')) {
    return (
      <div className="space-y-4">
        {/* Header with filter */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border rounded-lg p-4">
          <div className="flex-1">
            <h2 className="text-lg font-semibold">Orders</h2>
            <p className="text-sm text-gray-600">
              {orders.length} total order(s) • {filteredOrders.length} match filters
            </p>
          </div>
          <div className="flex flex-wrap gap-3 items-center">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent text-sm bg-white"
            >
              <option value="all">All Orders</option>
              <option value="succeeded">Succeeded</option>
              <option value="dispatched">Dispatched</option>
              <option value="refunded">Refunded</option>
            </select>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent text-sm bg-white"
            >
              <option value="all">All Months</option>
              {availableMonths.map((month) => (
                <option key={month.key} value={month.key}>
                  {month.label}
                </option>
              ))}
            </select>
            {onRefresh && (
              <button
                onClick={onRefresh}
                className="px-4 py-2 bg-gray-900 text-white rounded hover:bg-gray-800 text-sm"
              >
                Refresh
              </button>
            )}
          </div>
        </div>

        <div className="bg-white border rounded-lg p-8 text-center">
          <p className="text-gray-600">No orders found for the selected filters.</p>
          <button
            onClick={() => { setSelectedMonth('all'); setSelectedStatus('all'); }}
            className="mt-4 px-4 py-2 bg-gray-900 text-white rounded hover:bg-gray-800 text-sm"
          >
            Show All Orders
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with filter and refresh */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border rounded-lg p-4">
        <div className="flex-1">
          <h2 className="text-lg font-semibold">Orders</h2>
          <div className="text-sm text-gray-600">
            {selectedMonth === 'all' && selectedStatus === 'all' ? (
              <span>{filteredOrders.length} order(s) found</span>
            ) : (
              <span>
                {filteredOrders.length} order(s)
                {selectedStatus !== 'all' && (
                  <span>
                    ({selectedStatus === 'succeeded' ? 'Succeeded' : selectedStatus === 'dispatched' ? 'Dispatched' : 'Refunded'})
                  </span>
                )}
                {selectedMonth !== 'all' && (
                  <span> in {availableMonths.find(m => m.key === selectedMonth)?.label || 'selected period'}</span>
                )}
                {filteredTotal > 0 && filteredOrders.length > 0 && (
                  <span className="ml-2 font-medium">
                    • Total: {formatCurrency(filteredTotal, filteredOrders[0]?.currency || 'gbp')}
                  </span>
                )}
              </span>
            )}
            {(selectedMonth !== 'all' || selectedStatus !== 'all') && (
              <span className="text-gray-400 ml-2">
                (of {orders.length} total)
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent text-sm bg-white"
          >
            <option value="all">All Orders</option>
            <option value="succeeded">Succeeded</option>
            <option value="dispatched">Dispatched</option>
            <option value="refunded">Refunded</option>
          </select>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent text-sm bg-white"
          >
            <option value="all">All Months</option>
            {availableMonths.map((month) => (
              <option key={month.key} value={month.key}>
                {month.label}
              </option>
            ))}
          </select>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="px-4 py-2 bg-gray-900 text-white rounded hover:bg-gray-800 text-sm"
            >
              Refresh
            </button>
          )}
        </div>
      </div>

      {/* Orders List */}
      {filteredOrders.map((order) => {
        const isExpanded = expandedOrder === order.order_id;
        const items = order.items || [];
        const shippingAddress = order.shipping_address || {};

        return (
          <div
            key={order.order_id}
            className="bg-white border rounded-lg overflow-hidden hover:shadow-md transition-shadow"
          >
            {/* Order Header - Always Visible */}
            <div className="p-4">
              <div className="flex justify-between items-start">
                <div 
                  className="flex-1 cursor-pointer"
                  onClick={() => toggleOrder(order.order_id)}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-lg">Order #{getOrderDisplayId(order)}</h3>
                    <span
                      className={`px-2 py-1 text-xs rounded ${
                        isRefunded(order)
                          ? 'bg-red-100 text-red-800'
                          : isDispatched(order)
                          ? 'bg-blue-100 text-blue-800'
                          : order.status === 'succeeded'
                          ? 'bg-green-100 text-green-800'
                          : order.status === 'pending'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {isRefunded(order) ? 'Refunded' : isDispatched(order) ? 'Dispatched' : (order.status || 'unknown')}
                    </span>
                    {order.metadata?.delivery_method === 'express' && (
                      <span className="px-2 py-1 text-xs font-semibold rounded bg-orange-100 text-orange-900">
                        {order.shipping_address?.country === 'US' ? 'USA express delivery' : 'Next day delivery'}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm text-gray-600">
                    <div>
                      <span className="font-medium">Customer:</span>{' '}
                      {getOrderCustomerDisplayName(order)}
                    </div>
                    <div>
                      <span className="font-medium">Date:</span> {formatDate(order.order_date)}
                    </div>
                    <div>
                      <span className="font-medium">Total:</span>{' '}
                      {formatCurrency(order.total_amount, order.currency)}
                    </div>
                  </div>
                  {/* Tracking Information - Visible in Header */}
                  {(order.tracking?.tracking_number || order.tracking?.tracking_link || order.tracking?.carrier || order.metadata?.carrier) && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <div className="flex flex-wrap items-center gap-4 text-sm">
                        {(order.tracking?.carrier || order.metadata?.carrier) && (
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-700">Carrier:</span>
                            <span className="text-gray-900">{order.tracking?.carrier || order.metadata?.carrier}</span>
                          </div>
                        )}
                        {order.tracking?.tracking_number && (
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-700">Tracking #:</span>
                            <span className="text-gray-900 font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                              {order.tracking.tracking_number}
                            </span>
                          </div>
                        )}
                        {order.tracking?.tracking_link && (
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-700">Track:</span>
                            <a
                              href={order.tracking.tracking_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1"
                            >
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                              </svg>
                              View Tracking
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  <div className="mt-2 text-sm text-gray-500">
                    {items.length} item{items.length !== 1 ? 's' : ''} • {order.currency?.toUpperCase() || 'GBP'} • {order.customer_email}
                  </div>
                  {/* Address & Images - Visible in Header */}
                  <div className="mt-3 pt-3 border-t border-gray-200 flex flex-wrap items-center gap-4">
                    {(shippingAddress.line1 || shippingAddress.city) && (
                      <div className="text-sm text-gray-600">
                        <span className="font-medium text-gray-700">Ship to:</span>{' '}
                        {[shippingAddress.line1, shippingAddress.city, shippingAddress.postal_code].filter(Boolean).join(', ')}
                      </div>
                    )}
                    {items.length > 0 && (
                      <div className="flex gap-2 flex-wrap">
                        {items.slice(0, 4).map((item, idx) => {
                          const imgSrc = item.design_image || item.designImage || item.case_image || item.caseImage || item.image;
                          return imgSrc ? (
                            <img
                              key={idx}
                              src={normalizeImagePath(imgSrc)}
                              alt={item.caseName || item.name || 'Item'}
                              className="w-12 h-12 object-contain rounded border bg-white flex-shrink-0"
                              onError={(e) => { e.target.style.display = 'none'; }}
                            />
                          ) : (
                            <div key={idx} className="w-12 h-12 bg-gray-100 rounded border flex items-center justify-center flex-shrink-0">
                              <span className="text-xs text-gray-400">—</span>
                            </div>
                          );
                        })}
                        {items.length > 4 && (
                          <div className="w-12 h-12 bg-gray-100 rounded border flex items-center justify-center flex-shrink-0 text-xs text-gray-500 font-medium">
                            +{items.length - 4}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className="ml-4 flex items-center gap-3">
                  {/* Refunded Checkbox */}
                  <div
                    className="flex items-center gap-2"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRefundedToggle(order.order_id, isRefunded(order));
                    }}
                  >
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isRefunded(order)}
                        onChange={() => {}} // Handled by parent onClick
                        disabled={updatingOrders.has(order.order_id)}
                        className="w-5 h-5 text-red-600 border-gray-300 rounded focus:ring-red-500 focus:ring-2 cursor-pointer disabled:opacity-50"
                      />
                      <span className="text-sm text-gray-600">
                        {updatingOrders.has(order.order_id) ? 'Updating...' : 'Refunded'}
                      </span>
                    </label>
                  </div>

                  {/* Dispatched Checkbox */}
                  <div 
                    className="flex items-center gap-2"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDispatchedToggle(order.order_id, isDispatched(order));
                    }}
                  >
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isDispatched(order)}
                        onChange={() => {}} // Handled by parent onClick
                        disabled={updatingOrders.has(order.order_id)}
                        className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 focus:ring-2 cursor-pointer disabled:opacity-50"
                      />
                      <span className="text-sm text-gray-600">
                        {updatingOrders.has(order.order_id) ? 'Updating...' : 'Dispatched'}
                      </span>
                    </label>
                  </div>
                  {/* Expand/Collapse Arrow */}
                  <div 
                    className="cursor-pointer"
                    onClick={() => toggleOrder(order.order_id)}
                  >
                    <svg
                      className={`w-5 h-5 text-gray-400 transition-transform ${
                        isExpanded ? 'transform rotate-180' : ''
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Expanded Details */}
            {isExpanded && (
              <div className="border-t bg-gray-50 p-6">
                {/* Refunded Banner */}
                {isRefunded(order) && (
                  <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
                    <h4 className="font-semibold mb-3 text-gray-900">Refunded</h4>
                    {order.metadata?.refunded_at && (
                      <div className="text-sm">
                        <span className="font-medium text-gray-700">Refunded Date:</span>{' '}
                        <span className="text-gray-900">{formatDate(order.metadata.refunded_at)}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Dispatch Information - Prominent Section */}
                {(order.tracking?.tracking_number || order.tracking?.tracking_link || order.tracking?.carrier || order.metadata?.carrier || order.metadata?.dispatched_at) ? (
                  <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-semibold mb-3 text-gray-900 flex items-center gap-2">
                      <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Dispatch Information
                    </h4>
                    <div className="space-y-3">
                      {order.metadata?.dispatched_at && (
                        <div className="text-sm">
                          <span className="font-medium text-gray-700">Dispatched Date:</span>{' '}
                          <span className="text-gray-900">
                            {formatDate(order.metadata.dispatched_at)}
                          </span>
                        </div>
                      )}
                      {(order.tracking?.carrier || order.metadata?.carrier) && (
                        <div className="text-sm">
                          <span className="font-medium text-gray-700">Carrier:</span>{' '}
                          <span className="text-gray-900">{order.tracking?.carrier || order.metadata?.carrier}</span>
                        </div>
                      )}
                      {order.tracking?.tracking_number && (
                        <div className="text-sm">
                          <span className="font-medium text-gray-700">Tracking Number:</span>{' '}
                          <span className="text-gray-900 font-mono bg-white px-2 py-1 rounded border border-blue-200">
                            {order.tracking.tracking_number}
                          </span>
                        </div>
                      )}
                      {order.tracking?.tracking_link && (
                        <div className="text-sm">
                          <span className="font-medium text-gray-700">Tracking Link:</span>{' '}
                          <a
                            href={order.tracking.tracking_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 hover:underline inline-flex items-center gap-1 break-all"
                          >
                            <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                            </svg>
                            <span className="break-all">{order.tracking.tracking_link}</span>
                          </a>
                        </div>
                      )}
                      <div className="pt-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditTracking(order.order_id);
                          }}
                          className="px-3 py-1.5 text-xs text-gray-700 hover:text-gray-900 border border-gray-300 rounded hover:bg-white transition-colors"
                          disabled={updatingOrders.has(order.order_id)}
                        >
                          {isDispatched(order) ? 'Edit Tracking Info' : 'Add/Edit Tracking Info'}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                    <p className="text-sm text-amber-800 font-medium">Order has not been dispatched yet. No tracking information.</p>
                  </div>
                )}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Customer Information */}
                  <div>
                    <h4 className="font-semibold mb-3 text-gray-900">Customer Information</h4>
                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="font-medium text-gray-700">Name:</span>{' '}
                        {getOrderCustomerDisplayName(order)}
                      </div>
                      {(order.metadata?.customer_first_name || order.metadata?.customer_surname) && (
                        <div className="text-gray-600 pl-0 sm:pl-0">
                          {order.metadata?.customer_first_name && (
                            <div>
                              <span className="font-medium text-gray-700">First name:</span>{' '}
                              {order.metadata.customer_first_name}
                            </div>
                          )}
                          {order.metadata?.customer_surname && (
                            <div>
                              <span className="font-medium text-gray-700">Surname:</span>{' '}
                              {order.metadata.customer_surname}
                            </div>
                          )}
                        </div>
                      )}
                      <div>
                        <span className="font-medium text-gray-700">Email:</span>{' '}
                        <a
                          href={`mailto:${order.customer_email}`}
                          className="text-blue-600 hover:underline"
                        >
                          {order.customer_email}
                        </a>
                      </div>
                      {order.customer_phone && (
                        <div>
                          <span className="font-medium text-gray-700">Phone:</span>{' '}
                          <a
                            href={`tel:${order.customer_phone}`}
                            className="text-blue-600 hover:underline"
                          >
                            {order.customer_phone}
                          </a>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Shipping Address */}
                  <div>
                    <h4 className="font-semibold mb-3 text-gray-900">Shipping Address</h4>
                    {shippingAddress.line1 ? (
                      <div className="text-sm space-y-1">
                        <div>{shippingAddress.line1}</div>
                        {shippingAddress.line2 && <div>{shippingAddress.line2}</div>}
                        <div>
                          {shippingAddress.city}
                          {shippingAddress.state && `, ${shippingAddress.state}`}
                        </div>
                        <div>
                          {shippingAddress.postal_code} {shippingAddress.country}
                        </div>
                        {order.metadata?.delivery_method && (
                          <div className="pt-1">
                            <span className="font-medium">Delivery:</span>{' '}
                            {order.metadata.delivery_method !== 'express' && 'Standard'}
                            {order.metadata.delivery_method === 'express' &&
                              (shippingAddress.country === 'US' ? 'USA express, 3–4 business days (£38)' : 'Next business day (£7.30)')}
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">No shipping address provided</p>
                    )}
                  </div>
                </div>

                {/* Order Items */}
                <div className="mt-6">
                  <h4 className="font-semibold mb-3 text-gray-900">Order Items</h4>
                  <div className="space-y-4">
                    {items.map((item, index) => (
                      <div
                        key={index}
                        className="bg-white border rounded p-4 flex gap-4"
                      >
                        {/* Item Image */}
                        <div className="flex-shrink-0">
                          {(item.design_image || item.designImage) ? (
                            <img
                              src={normalizeImagePath(item.design_image || item.designImage)}
                              alt={item.caseName || item.name || 'Custom design'}
                              className="w-28 h-28 md:w-32 md:h-32 object-contain rounded border bg-white"
                              onError={(e) => {
                                const fallback = item.case_image || item.caseImage || item.image;
                                if (fallback && e.target.src !== normalizeImagePath(fallback)) {
                                  e.target.src = normalizeImagePath(fallback);
                                } else {
                                  e.target.style.display = 'none';
                                }
                              }}
                            />
                          ) : (item.case_image || item.caseImage || item.image) ? (
                            <img
                              src={normalizeImagePath(item.case_image || item.caseImage || item.image)}
                              alt={item.caseName || item.name || 'Case'}
                              className="w-28 h-28 md:w-32 md:h-32 object-contain rounded border bg-white"
                              onError={(e) => {
                                e.target.style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className="w-24 h-24 bg-gray-200 rounded border flex items-center justify-center">
                              <span className="text-xs text-gray-500">No image</span>
                            </div>
                          )}
                        </div>

                        {/* Item Details */}
                        <div className="flex-1">
                          <h5 className="font-medium text-gray-900">
                            {item.caseName || item.name || 'Custom Case'}
                          </h5>
                          <div className="mt-1 space-y-1 text-sm text-gray-600">
                            {item.case_type && (
                              <div>
                                <span className="font-medium">Type:</span> {item.case_type}
                              </div>
                            )}
                            {(item.color || item.case_image || item.caseImage || item.image) && (
                              <div>
                                <span className="font-medium">Color:</span>{' '}
                                {getColorName(item.color, item.case_image || item.caseImage || item.image) || item.color || '—'}
                              </div>
                            )}
                            <div>
                              <span className="font-medium">Quantity:</span> {item.quantity || 1}
                            </div>
                            {((item.pinsDetails && item.pinsDetails.length > 0) || (item.pins && item.pins.length > 0)) && (
                              <div>
                                <span className="font-medium">Charms:</span>{' '}
                                {(item.pinsDetails || item.pins || []).map((pin, i) => (
                                  <span key={i}>
                                    {typeof pin === 'object' ? (pin.name || pin.src || 'Charm') : pin}
                                    {i < (item.pinsDetails || item.pins).length - 1 ? ', ' : ''}
                                  </span>
                                ))}
                              </div>
                            )}
                            {String(item.customText || item.custom_text || '').trim() && (
                              <div>
                                <span className="font-medium">Custom text:</span> &quot;{String(item.customText || item.custom_text).trim()}&quot;
                              </div>
                            )}
                            {item.custom_design && (
                              <span className="inline-block px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded mt-1">
                                Custom Design
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Item Price */}
                        <div className="text-right">
                          <div className="font-semibold text-gray-900">
                            {formatCurrency(
                              item.total_price ?? (item.totalPrice ?? ((item.unit_price ?? item.price ?? 0) * (item.quantity || 1))),
                              order.currency
                            )}
                          </div>
                          {item.quantity > 1 && (item.unit_price ?? item.price) != null && (
                            <div className="text-sm text-gray-500 mt-1">
                              {formatCurrency(item.unit_price ?? item.price ?? 0, order.currency)} each
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Order Summary - All Order Information */}
                <div className="mt-6 pt-4 border-t">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-3 text-sm">
                      <h4 className="font-semibold text-gray-900">Order Details</h4>
                      <div className="space-y-2 text-gray-600">
                        <div>
                          <span className="font-medium">Order #:</span>{' '}
                          <span className="font-mono">{order.order_number || getOrderDisplayId(order)}</span>
                        </div>
                        <div>
                          <span className="font-medium">Order ID:</span>{' '}
                          <code className="text-xs bg-gray-100 px-2 py-1 rounded break-all">{order.order_id}</code>
                        </div>
                        <div>
                          <span className="font-medium">Payment Intent:</span>{' '}
                          <code className="text-xs bg-gray-100 px-2 py-1 rounded break-all">{order.payment_intent_id || 'N/A'}</code>
                        </div>
                        <div>
                          <span className="font-medium">Date:</span> {formatDate(order.order_date)}
                        </div>
                        <div>
                          <span className="font-medium">Status:</span>{' '}
                          <span className="capitalize">{order.status || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="font-medium">Currency:</span> {order.currency?.toUpperCase() || 'GBP'}
                        </div>
                        {order.user_id && (
                          <div>
                            <span className="font-medium">User ID:</span>{' '}
                            <code className="text-xs bg-gray-100 px-2 py-1 rounded break-all">{order.user_id}</code>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col justify-between">
                      <div className="text-sm text-gray-600 mb-2">
                        <span className="font-medium">Items:</span> {items.length} item{items.length !== 1 ? 's' : ''}
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-gray-600">Total Amount</div>
                        <div className="text-2xl font-bold text-gray-900">
                          {formatCurrency(order.total_amount, order.currency)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Dispatch Modal */}
      {dispatchModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">
              {dispatchModal.currentDispatched ? 'Edit Tracking Information' : 'Dispatch Order'}
            </h3>
            <p className="text-sm text-gray-600 mb-6">
              {dispatchModal.currentDispatched 
                ? 'Update tracking information for this dispatched order:'
                : 'Enter tracking information for this order (optional):'}
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Posted with
                </label>
                <select
                  value={trackingCarrier}
                  onChange={(e) => handleCarrierChange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white text-gray-900"
                >
                  {TRACKING_CARRIERS.map((carrier) => (
                    <option key={carrier.id} value={carrier.id}>
                      {carrier.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tracking Number
                </label>
                <input
                  type="text"
                  value={trackingNumber}
                  onChange={(e) => handleTrackingNumberChange(e.target.value)}
                  placeholder={trackingCarrier === 'Royal Mail' ? 'Royal Mail tracking number' : 'e.g., Evri tracking number'}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tracking Link (sent to customer in email)
                </label>
                <input
                  type="url"
                  value={trackingLink}
                  onChange={(e) => setTrackingLink(e.target.value)}
                  placeholder={
                    trackingCarrier === 'Royal Mail'
                      ? 'https://www.royalmail.com/track-your-item'
                      : 'https://www.evri.com/track-a-parcel'
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                />
              </div>
            </div>

            <div className="mt-6 flex gap-3 justify-end">
              <button
                onClick={() => {
                  setDispatchModal(null);
                  setTrackingNumber('');
                  setTrackingLink('');
                  setTrackingCarrier('');
                }}
                className="px-4 py-2 text-sm text-gray-700 hover:text-gray-900 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                disabled={updatingOrders.has(dispatchModal.orderId)}
              >
                Cancel
              </button>
              <button
                onClick={handleDispatchSubmit}
                disabled={updatingOrders.has(dispatchModal.orderId)}
                className="px-4 py-2 text-sm bg-gray-900 text-white rounded-md hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {updatingOrders.has(dispatchModal.orderId) 
                  ? (dispatchModal.currentDispatched ? 'Updating...' : 'Dispatching...')
                  : (dispatchModal.currentDispatched ? 'Update Tracking' : 'Dispatch Order')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrdersTab;
