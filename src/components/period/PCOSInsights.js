import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, CheckCircle, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { differenceInMonths } from 'date-fns';

export default function PCOSInsights({ user, refreshKey }) {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyzePCOSRisk();
  }, [user, refreshKey]);

  const analyzePCOSRisk = async () => {
    try {
      const periods = await base44.entities.PeriodLog.filter(
        { user_id: user.id },
        '-start_date',
        12
      );

      if (periods.length < 3) {
        setInsights({
          type: 'info',
          message: 'Log at least 3 periods to get PCOS insights'
        });
        setLoading(false);
        return;
      }

      // Check for irregular cycles
      const cycles = periods.filter(p => p.cycle_length).map(p => p.cycle_length);
      const avgCycle = cycles.reduce((sum, c) => sum + c, 0) / cycles.length;
      const irregularCycles = cycles.filter(c => Math.abs(c - avgCycle) > 7).length;

      // Check for missed periods (gaps > 35 days)
      const missedPeriods = cycles.filter(c => c > 35).length;

      // Analyze symptoms
      const allSymptoms = periods.flatMap(p => p.symptoms || []);
      const pcosRelatedSymptoms = ['Acne', 'Mood Swings', 'Fatigue', 'Headache'];
      const symptomFrequency = pcosRelatedSymptoms.reduce((acc, symptom) => {
        acc[symptom] = allSymptoms.filter(s => s === symptom).length;
        return acc;
      }, {});

      const highFrequencySymptoms = Object.entries(symptomFrequency)
        .filter(([_, count]) => count >= periods.length * 0.6)
        .map(([symptom, _]) => symptom);

      // Calculate risk
      let riskScore = 0;
      const warnings = [];

      if (avgCycle > 35 || avgCycle < 21) {
        riskScore += 2;
        warnings.push(`Average cycle length is ${Math.round(avgCycle)} days (normal: 21-35)`);
      }

      if (irregularCycles >= cycles.length * 0.5) {
        riskScore += 2;
        warnings.push('More than half of your cycles are irregular');
      }

      if (missedPeriods > 0) {
        riskScore += 1;
        warnings.push(`${missedPeriods} cycle(s) longer than 35 days`);
      }

      if (highFrequencySymptoms.length >= 2) {
        riskScore += 1;
        warnings.push(`Frequent symptoms: ${highFrequencySymptoms.join(', ')}`);
      }

      // Determine risk level
      let type, message, recommendations;
      
      if (riskScore === 0) {
        type = 'success';
        message = 'Your cycles appear regular and healthy';
        recommendations = ['Keep logging your periods to track your health'];
      } else if (riskScore <= 2) {
        type = 'warning';
        message = 'Some irregularities detected - monitor your cycles';
        recommendations = [
          'Continue tracking your periods',
          'Maintain a healthy diet and exercise',
          'Consider consulting a doctor if symptoms persist'
        ];
      } else {
        type = 'danger';
        message = 'Multiple PCOS indicators detected - consult a healthcare provider';
        recommendations = [
          'Schedule an appointment with a gynecologist',
          'Get hormonal tests done (FSH, LH, Testosterone)',
          'Consider an ultrasound to check for ovarian cysts',
          'Maintain a healthy lifestyle with regular exercise'
        ];
      }

      setInsights({
        type,
        message,
        warnings,
        recommendations,
        stats: {
          avgCycle: Math.round(avgCycle),
          irregularRate: Math.round((irregularCycles / cycles.length) * 100),
          periodsTracked: periods.length
        }
      });
    } catch (err) {
      toast.error('Failed to analyze PCOS risk');
    } finally {
      setLoading(false);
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

  if (!insights) return null;

  const getAlertStyle = () => {
    switch (insights.type) {
      case 'success': return 'bg-green-50 border-green-200 text-green-800';
      case 'warning': return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      case 'danger': return 'bg-red-50 border-red-200 text-red-800';
      default: return 'bg-blue-50 border-blue-200 text-blue-800';
    }
  };

  const getIcon = () => {
    switch (insights.type) {
      case 'success': return <CheckCircle className="w-5 h-5" />;
      case 'warning': case 'danger': return <AlertTriangle className="w-5 h-5" />;
      default: return <TrendingUp className="w-5 h-5" />;
    }
  };

  return (
    <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5" />
          Health Insights
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert className={getAlertStyle()}>
          <div className="flex items-start gap-3">
            {getIcon()}
            <div className="flex-1">
              <AlertDescription className="font-medium">
                {insights.message}
              </AlertDescription>
            </div>
          </div>
        </Alert>

        {insights.stats && (
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold text-gray-900">{insights.stats.avgCycle}</p>
              <p className="text-xs text-gray-600 mt-1">Avg Cycle</p>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold text-gray-900">{insights.stats.irregularRate}%</p>
              <p className="text-xs text-gray-600 mt-1">Irregular</p>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold text-gray-900">{insights.stats.periodsTracked}</p>
              <p className="text-xs text-gray-600 mt-1">Logged</p>
            </div>
          </div>
        )}

        {insights.warnings && insights.warnings.length > 0 && (
          <div>
            <p className="font-medium text-sm text-gray-700 mb-2">Observations:</p>
            <ul className="space-y-1">
              {insights.warnings.map((warning, index) => (
                <li key={index} className="text-sm text-gray-600 flex items-start gap-2">
                  <span className="text-orange-500 mt-0.5">•</span>
                  <span>{warning}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {insights.recommendations && (
          <div>
            <p className="font-medium text-sm text-gray-700 mb-2">Recommendations:</p>
            <ul className="space-y-1">
              {insights.recommendations.map((rec, index) => (
                <li key={index} className="text-sm text-gray-600 flex items-start gap-2">
                  <span className="text-purple-500 mt-0.5">✓</span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="text-xs text-gray-500 mt-4 pt-4 border-t">
          * This is not a medical diagnosis. Please consult a healthcare provider for proper evaluation.
        </p>
      </CardContent>
    </Card>
  );
}