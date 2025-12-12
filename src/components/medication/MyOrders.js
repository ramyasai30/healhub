import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Pill, MapPin, Calendar, Clock, Package } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

export default function MyOrders({ user }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrders();
  }, [user]);

  const loadOrders = async () => {
    try {
      const myOrders = await base44.entities.MedicationRefill.filter(
        { user_id: user.id },
        '-created_date'
      );
      setOrders(myOrders);
    } catch (err) {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'delivered': return 'bg-green-100 text-green-700 border-green-200';
      case 'out_for_delivery': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'pharmacy_notified': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'cancelled': return 'bg-gray-100 text-gray-700 border-gray-200';
      default: return 'bg-purple-100 text-purple-700 border-purple-200';
    }
  };

  const cancelOrder = async (orderId) => {
    try {
      await base44.entities.MedicationRefill.update(orderId, { status: 'cancelled' });
      loadOrders();
      toast.success('Order cancelled');
    } catch (err) {
      toast.error('Failed to cancel order');
    }
  };

  if (loading) {
    return (
      <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
        <CardContent className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mx-auto"></div>
        </CardContent>
      </Card>
    );
  }

  if (orders.length === 0) {
    return (
      <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
        <CardContent className="text-center py-12">
          <Pill className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600">No medication orders yet</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map(order => (
        <Card key={order.id} className="border-0 shadow-lg bg-white/80 backdrop-blur">
          <CardContent className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Package className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Badge className={getStatusColor(order.status)}>
                      {order.status.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  <p className="font-medium text-gray-900">{order.pharmacy_location?.name}</p>
                </div>
              </div>
              {order.status === 'scheduled' && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => cancelOrder(order.id)}
                  className="text-red-600"
                >
                  Cancel
                </Button>
              )}
            </div>

            {/* Medications */}
            <div className="mb-4">
              <p className="text-sm font-medium text-gray-700 mb-2">Medications:</p>
              <div className="space-y-1">
                {order.medications?.map((med, index) => (
                  <div key={index} className="flex items-center gap-2 text-sm text-gray-600">
                    <Pill className="w-4 h-4" />
                    <span>{med.name} ({med.dosage}) - Qty: {med.quantity}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Details */}
            <div className="space-y-2 text-sm text-gray-600">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{order.delivery_address}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                <span>Delivery: {format(new Date(order.delivery_date), 'PPP')}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>Ordered: {format(new Date(order.created_date), 'PPp')}</span>
              </div>
            </div>

            {order.notes && (
              <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-700">{order.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}