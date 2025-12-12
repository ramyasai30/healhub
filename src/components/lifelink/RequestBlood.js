import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertCircle, MapPin } from 'lucide-react';
import { toast } from 'sonner';

export default function RequestBlood({ user }) {
  const [formData, setFormData] = useState({
    blood_group: '',
    urgency: 'normal',
    hospital_name: '',
    units_needed: 1,
    notes: '',
    location: user?.location || {}
  });
  const [loading, setLoading] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);

  const getLocation = () => {
    setGettingLocation(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          
          try {
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
            );
            const data = await response.json();
            
            setFormData(prev => ({
              ...prev,
              location: {
                lat: latitude,
                lng: longitude,
                address: data.display_name || `${latitude}, ${longitude}`
              }
            }));
          } catch (err) {
            setFormData(prev => ({
              ...prev,
              location: {
                lat: latitude,
                lng: longitude,
                address: `${latitude}, ${longitude}`
              }
            }));
          }
          setGettingLocation(false);
        },
        (err) => {
          toast.error('Unable to get location');
          setGettingLocation(false);
        }
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await base44.entities.BloodRequest.create({
        ...formData,
        requester_id: user.id,
        requester_name: user.full_name,
        requester_phone: user.phone,
        status: 'active'
      });

      toast.success('Blood request created successfully!');
      
      // Reset form
      setFormData({
        blood_group: '',
        urgency: 'normal',
        hospital_name: '',
        units_needed: 1,
        notes: '',
        location: user?.location || {}
      });
    } catch (err) {
      toast.error('Failed to create request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          Request Blood
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label>Blood Group Needed *</Label>
              <Select 
                value={formData.blood_group} 
                onValueChange={(val) => setFormData({...formData, blood_group: val})}
                required
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select blood group" />
                </SelectTrigger>
                <SelectContent>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => (
                    <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Urgency Level</Label>
              <Select 
                value={formData.urgency} 
                onValueChange={(val) => setFormData({...formData, urgency: val})}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Hospital Name</Label>
              <Input
                value={formData.hospital_name}
                onChange={(e) => setFormData({...formData, hospital_name: e.target.value})}
                className="mt-1"
                placeholder="Enter hospital name"
              />
            </div>

            <div>
              <Label>Units Needed</Label>
              <Input
                type="number"
                min="1"
                value={formData.units_needed}
                onChange={(e) => setFormData({...formData, units_needed: parseInt(e.target.value)})}
                className="mt-1"
              />
            </div>
          </div>

          <div>
            <Label>Location *</Label>
            <div className="flex gap-2 mt-1">
              <Input
                value={formData.location?.address || ''}
                onChange={(e) => setFormData({...formData, location: {...formData.location, address: e.target.value}})}
                placeholder="Enter location"
                required
              />
              <Button
                type="button"
                onClick={getLocation}
                disabled={gettingLocation}
                variant="outline"
                className="px-4"
              >
                <MapPin className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div>
            <Label>Additional Notes</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData({...formData, notes: e.target.value})}
              className="mt-1"
              rows={3}
              placeholder="Any additional information..."
            />
          </div>

          <Button 
            type="submit" 
            disabled={loading}
            className="w-full bg-red-600 hover:bg-red-700"
          >
            {loading ? 'Creating Request...' : 'Submit Request'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}