import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Heart, MapPin, Clock, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

export default function MyRequests({ user }) {
  const [requests, setRequests] = useState([]);
  const [isDonor, setIsDonor] = useState(user?.is_donor || false);
  const [isAvailable, setIsAvailable] = useState(user?.donor_available || false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRequests();
  }, [user]);

  const loadRequests = async () => {
    try {
      const myRequests = await base44.entities.BloodRequest.filter(
        { requester_id: user.id },
        '-created_date'
      );
      setRequests(myRequests);
    } catch (err) {
      toast.error('Failed to load requests');
    } finally {
      setLoading(false);
    }
  };

  const updateDonorStatus = async (field, value) => {
    try {
      await base44.auth.updateMe({ [field]: value });
      
      if (field === 'is_donor') {
        setIsDonor(value);
        if (!value) {
          setIsAvailable(false);
          await base44.auth.updateMe({ donor_available: false });
        }
      } else {
        setIsAvailable(value);
      }
      
      toast.success('Donor status updated');
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const cancelRequest = async (requestId) => {
    try {
      await base44.entities.BloodRequest.update(requestId, { status: 'cancelled' });
      loadRequests();
      toast.success('Request cancelled');
    } catch (err) {
      toast.error('Failed to cancel request');
    }
  };

  const getUrgencyColor = (urgency) => {
    switch (urgency) {
      case 'critical': return 'bg-red-100 text-red-700 border-red-200';
      case 'urgent': return 'bg-orange-100 text-orange-700 border-orange-200';
      default: return 'bg-blue-100 text-blue-700 border-blue-200';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'fulfilled': return 'bg-green-100 text-green-700 border-green-200';
      case 'cancelled': return 'bg-gray-100 text-gray-700 border-gray-200';
      default: return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Donor Status Card */}
      <Card className="border-0 shadow-lg bg-gradient-to-br from-red-500 to-pink-500 text-white">
        <CardContent className="p-6">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Heart className="w-6 h-6" fill="white" />
            Donor Status
          </h3>
          
          <div className="space-y-4 bg-white/10 backdrop-blur rounded-lg p-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="is-donor" className="text-white font-medium">
                Register as Blood Donor
              </Label>
              <Switch
                id="is-donor"
                checked={isDonor}
                onCheckedChange={(checked) => updateDonorStatus('is_donor', checked)}
              />
            </div>
            
            {isDonor && (
              <div className="flex items-center justify-between pt-2 border-t border-white/20">
                <Label htmlFor="is-available" className="text-white font-medium">
                  Available to Donate
                </Label>
                <Switch
                  id="is-available"
                  checked={isAvailable}
                  onCheckedChange={(checked) => updateDonorStatus('donor_available', checked)}
                />
              </div>
            )}
          </div>
          
          {isDonor && isAvailable && (
            <p className="text-sm text-red-100 mt-4">
              ✓ You're registered as an available donor. Others can see and contact you for donations.
            </p>
          )}
        </CardContent>
      </Card>

      {/* My Requests */}
      <div>
        <h3 className="text-xl font-bold text-gray-900 mb-4">My Blood Requests</h3>
        
        {loading ? (
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
            <CardContent className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-red-500 border-t-transparent mx-auto"></div>
            </CardContent>
          </Card>
        ) : requests.length === 0 ? (
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
            <CardContent className="text-center py-12">
              <Heart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">No blood requests yet</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {requests.map(request => (
              <Card key={request.id} className="border-0 shadow-lg bg-white/80 backdrop-blur">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className="bg-red-100 text-red-700 border-red-200">
                          {request.blood_group}
                        </Badge>
                        <Badge className={getUrgencyColor(request.urgency)}>
                          {request.urgency}
                        </Badge>
                        <Badge className={getStatusColor(request.status)}>
                          {request.status}
                        </Badge>
                      </div>
                      {request.hospital_name && (
                        <p className="font-medium text-gray-900">{request.hospital_name}</p>
                      )}
                    </div>
                    {request.status === 'active' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => cancelRequest(request.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        Cancel
                      </Button>
                    )}
                  </div>

                  <div className="space-y-2 text-sm text-gray-600">
                    {request.location?.address && (
                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        <span>{request.location.address}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      <span>{format(new Date(request.created_date), 'PPp')}</span>
                    </div>
                    {request.notes && (
                      <p className="text-gray-700 mt-2">{request.notes}</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}