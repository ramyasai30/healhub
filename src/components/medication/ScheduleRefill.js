import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Trash2, Calendar } from 'lucide-react';
import { toast } from 'sonner';

export default function ScheduleRefill({ user }) {
  const [medications, setMedications] = useState([
    { name: '', dosage: '', quantity: 1 }
  ]);
  const [pharmacy, setPharmacy] = useState({
    name: '',
    address: '',
    phone: '',
    email: ''
  });
  const [deliveryAddress, setDeliveryAddress] = useState(user?.location?.address || '');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const addMedication = () => {
    setMedications([...medications, { name: '', dosage: '', quantity: 1 }]);
  };

  const removeMedication = (index) => {
    setMedications(medications.filter((_, i) => i !== index));
  };

  const updateMedication = (index, field, value) => {
    const updated = [...medications];
    updated[index][field] = value;
    setMedications(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const refill = await base44.entities.MedicationRefill.create({
        user_id: user.id,
        medications,
        pharmacy_location: pharmacy,
        delivery_address: deliveryAddress,
        delivery_date: deliveryDate,
        status: 'scheduled',
        notes
      });

      // Send notification to pharmacy
      if (pharmacy.email) {
        await base44.integrations.Core.SendEmail({
          to: pharmacy.email,
          subject: 'New Medication Delivery Order - HealthHub',
          body: `New medication delivery order:\n\nPatient: ${user.full_name}\nDelivery Address: ${deliveryAddress}\nDelivery Date: ${deliveryDate}\n\nMedications:\n${medications.map(m => `- ${m.name} (${m.dosage}) x${m.quantity}`).join('\n')}\n\nNotes: ${notes || 'None'}\n\nPlease prepare and deliver one day before the scheduled date.\n\nHealthHub`
        });
      }

      toast.success('Refill scheduled successfully! Pharmacy notified.');
      
      // Reset form
      setMedications([{ name: '', dosage: '', quantity: 1 }]);
      setPharmacy({ name: '', address: '', phone: '', email: '' });
      setDeliveryDate('');
      setNotes('');
    } catch (err) {
      toast.error('Failed to schedule refill');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Schedule Medication Refill
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Medications */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <Label className="text-base font-semibold">Medications</Label>
              <Button type="button" onClick={addMedication} size="sm" variant="outline">
                <Plus className="w-4 h-4 mr-1" />
                Add
              </Button>
            </div>
            
            <div className="space-y-3">
              {medications.map((med, index) => (
                <div key={index} className="flex gap-2 items-end">
                  <div className="flex-1">
                    <Input
                      placeholder="Medicine name"
                      value={med.name}
                      onChange={(e) => updateMedication(index, 'name', e.target.value)}
                      required
                    />
                  </div>
                  <div className="w-32">
                    <Input
                      placeholder="Dosage"
                      value={med.dosage}
                      onChange={(e) => updateMedication(index, 'dosage', e.target.value)}
                      required
                    />
                  </div>
                  <div className="w-24">
                    <Input
                      type="number"
                      min="1"
                      placeholder="Qty"
                      value={med.quantity}
                      onChange={(e) => updateMedication(index, 'quantity', parseInt(e.target.value))}
                      required
                    />
                  </div>
                  {medications.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeMedication(index)}
                      className="text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Pharmacy Details */}
          <div>
            <Label className="text-base font-semibold mb-3 block">Pharmacy Details</Label>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Pharmacy Name *</Label>
                <Input
                  value={pharmacy.name}
                  onChange={(e) => setPharmacy({...pharmacy, name: e.target.value})}
                  className="mt-1"
                  required
                />
              </div>
              <div>
                <Label>Phone</Label>
                <Input
                  value={pharmacy.phone}
                  onChange={(e) => setPharmacy({...pharmacy, phone: e.target.value})}
                  className="mt-1"
                  placeholder="+1234567890"
                />
              </div>
              <div>
                <Label>Email *</Label>
                <Input
                  type="email"
                  value={pharmacy.email}
                  onChange={(e) => setPharmacy({...pharmacy, email: e.target.value})}
                  className="mt-1"
                  required
                />
              </div>
              <div>
                <Label>Address</Label>
                <Input
                  value={pharmacy.address}
                  onChange={(e) => setPharmacy({...pharmacy, address: e.target.value})}
                  className="mt-1"
                />
              </div>
            </div>
          </div>

          {/* Delivery Details */}
          <div>
            <Label className="text-base font-semibold mb-3 block">Delivery Details</Label>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Delivery Address *</Label>
                <Input
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="mt-1"
                  required
                />
              </div>
              <div>
                <Label>Delivery Date *</Label>
                <Input
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="mt-1"
                  min={new Date().toISOString().split('T')[0]}
                  required
                />
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <Label>Additional Notes</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1"
              rows={3}
              placeholder="Any special instructions..."
            />
          </div>

          <Button 
            type="submit" 
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            {loading ? 'Scheduling...' : 'Schedule Refill'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}