import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Droplets, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { format, differenceInDays } from 'date-fns';

export default function PeriodHistory({ user, refreshKey }) {
  const [periods, setPeriods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nextPeriod, setNextPeriod] = useState(null);

  useEffect(() => {
    loadPeriods();
  }, [user, refreshKey]);

  const loadPeriods = async () => {
    try {
      const logs = await base44.entities.PeriodLog.filter(
        { user_id: user.id },
        '-start_date',
        10
      );
      setPeriods(logs);

      // Calculate next period prediction
      if (logs.length >= 2) {
        const avgCycle = logs
          .filter(l => l.cycle_length)
          .reduce((sum, l) => sum + l.cycle_length, 0) / logs.filter(l => l.cycle_length).length;
        
        const lastPeriod = logs[0];
        const lastDate = new Date(lastPeriod.start_date);
        const predictedDate = new Date(lastDate.getTime() + avgCycle * 24 * 60 * 60 * 1000);
        const daysUntil = differenceInDays(predictedDate, new Date());
        
        setNextPeriod({
          date: predictedDate,
          daysUntil,
          avgCycle: Math.round(avgCycle)
        });
      }
    } catch (err) {
      toast.error('Failed to load period history');
    } finally {
      setLoading(false);
    }
  };

  const getFlowColor = (intensity) => {
    switch (intensity) {
      case 'light': return 'bg-pink-100 text-pink-700 border-pink-200';
      case 'heavy': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-purple-100 text-purple-700 border-purple-200';
    }
  };

  if (loading) {
    return (
      <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
        <CardContent className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-500 border-t-transparent mx-auto"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Period History
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Next Period Prediction */}
        {nextPeriod && (
          <div className="mb-6 p-4 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm mb-1">Next Period Expected</p>
                <p className="text-2xl font-bold">{format(nextPeriod.date, 'MMM d, yyyy')}</p>
                <p className="text-purple-100 text-sm mt-1">
                  {nextPeriod.daysUntil > 0 ? `in ${nextPeriod.daysUntil} days` : 'Due now'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-purple-100 text-sm">Avg Cycle</p>
                <p className="text-2xl font-bold">{nextPeriod.avgCycle}</p>
                <p className="text-purple-100 text-sm">days</p>
              </div>
            </div>
          </div>
        )}

        {/* History List */}
        {periods.length === 0 ? (
          <div className="text-center py-8">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600">No periods logged yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {periods.map(period => (
              <div key={period.id} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-medium text-gray-900">
                      {format(new Date(period.start_date), 'MMM d, yyyy')}
                      {period.end_date && ` - ${format(new Date(period.end_date), 'MMM d')}`}
                    </p>
                    {period.cycle_length && (
                      <p className="text-sm text-gray-600 mt-1">
                        <TrendingUp className="w-3 h-3 inline mr-1" />
                        {period.cycle_length} day cycle
                      </p>
                    )}
                  </div>
                  <Badge className={getFlowColor(period.flow_intensity)}>
                    <Droplets className="w-3 h-3 mr-1" />
                    {period.flow_intensity}
                  </Badge>
                </div>

                {period.symptoms && period.symptoms.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {period.symptoms.map(symptom => (
                      <Badge key={symptom} variant="outline" className="text-xs">
                        {symptom}
                      </Badge>
                    ))}
                  </div>
                )}

                {period.notes && (
                  <p className="text-sm text-gray-600 mt-2">{period.notes}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}