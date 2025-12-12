import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Calendar, Plus } from 'lucide-react';
import { toast } from 'sonner';

const SYMPTOMS = [
  'Cramps', 'Headache', 'Mood Swings', 'Fatigue', 'Bloating',
  'Acne', 'Back Pain', 'Breast Tenderness', 'Food Cravings'
];

export default function LogPeriod({ user, onSuccess }) {
  const [formData, setFormData] = useState({
    start_date: '',
    end_date: '',
    flow_intensity: 'moderate',
    symptoms: [],
    notes: ''
  });
  const [loading, setLoading] = useState(false);

  const toggleSymptom = (symptom) => {
    const current = formData.symptoms || [];
    if (current.includes(symptom)) {
      setFormData({...formData, symptoms: current.filter(s => s !== symptom)});
    } else {
      setFormData({...formData, symptoms: [...current, symptom]});
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Calculate cycle length if there's a previous period
      const previousPeriods = await base44.entities.PeriodLog.filter(
        { user_id: user.id },
        '-start_date',
        1
      );

      let cycle_length = null;
      if (previousPeriods.length > 0) {
        const lastPeriod = previousPeriods[0];
        const lastDate = new Date(lastPeriod.start_date);
        const currentDate = new Date(formData.start_date);
        cycle_length = Math.floor((currentDate - lastDate) / (1000 * 60 * 60 * 24));
      }

      await base44.entities.PeriodLog.create({
        ...formData,
        user_id: user.id,
        cycle_length
      });

      toast.success('Period logged successfully!');
      
      // Reset form
      setFormData({
        start_date: '',
        end_date: '',
        flow_intensity: 'moderate',
        symptoms: [],
        notes: ''
      });
      
      if (onSuccess) onSuccess();
    } catch (err) {
      toast.error('Failed to log period');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Plus className="w-5 h-5" />
          Log Period
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label>Start Date *</Label>
              <Input
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({...formData, start_date: e.target.value})}
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label>End Date</Label>
              <Input
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData({...formData, end_date: e.target.value})}
                className="mt-1"
              />
            </div>
          </div>

          <div>
            <Label>Flow Intensity</Label>
            <Select 
              value={formData.flow_intensity} 
              onValueChange={(val) => setFormData({...formData, flow_intensity: val})}
            >
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="moderate">Moderate</SelectItem>
                <SelectItem value="heavy">Heavy</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="mb-3 block">Symptoms</Label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {SYMPTOMS.map(symptom => (
                <div key={symptom} className="flex items-center space-x-2">
                  <Checkbox
                    id={symptom}
                    checked={formData.symptoms?.includes(symptom)}
                    onCheckedChange={() => toggleSymptom(symptom)}
                  />
                  <label
                    htmlFor={symptom}
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                  >
                    {symptom}
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div>
            <Label>Notes</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData({...formData, notes: e.target.value})}
              className="mt-1"
              rows={3}
              placeholder="Any additional notes..."
            />
          </div>

          <Button 
            type="submit" 
            disabled={loading}
            className="w-full bg-purple-600 hover:bg-purple-700"
          >
            {loading ? 'Logging...' : 'Log Period'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}