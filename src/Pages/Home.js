import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Heart,
  Pill,
  Calendar,
  AlertCircle,
  MessageCircle,
  FileText,
  User,
  Activity,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function Home() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (err) {
      base44.auth.redirectToLogin();
    } finally {
      setLoading(false);
    }
  };

  const features = [
    {
      icon: Heart,
      title: 'LifeLink',
      description: 'Find blood donors & hospitals nearby',
      color: 'from-red-500 to-pink-500',
      page: 'LifeLink'
    },
    {
      icon: Pill,
      title: 'Medication Refill',
      description: 'Schedule pharmacy delivery',
      color: 'from-blue-500 to-cyan-500',
      page: 'MedicationRefill'
    },
    {
      icon: Calendar,
      title: 'Period Tracker',
      description: 'Track cycles & PCOS symptoms',
      color: 'from-purple-500 to-pink-500',
      page: 'PeriodTracker'
    },
    {
      icon: AlertCircle,
      title: 'Emergency SOS',
      description: 'Quick access to emergency help',
      color: 'from-red-600 to-orange-500',
      page: 'EmergencySOS'
    },
    {
      icon: MessageCircle,
      title: 'AI Assistant',
      description: 'Health chat & symptom analyzer',
      color: 'from-teal-500 to-green-500',
      page: 'AIAssistant'
    },
    {
      icon: FileText,
      title: 'Medical Records',
      description: 'Store & share your health data',
      color: 'from-indigo-500 to-blue-500',
      page: 'MedicalRecords'
    }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 via-blue-50 to-cyan-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-teal-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-blue-50 to-cyan-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                <Heart className="w-6 h-6 text-white" fill="white" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">
                HealthHub
              </h1>
            </div>
            <Link to={createPageUrl('Profile')}>
              <Button variant="ghost" size="icon" className="rounded-full">
                <User className="w-5 h-5" />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, {user?.full_name?.split(' ')[0] || 'there'}! 👋
          </h2>
          <p className="text-gray-600">Your complete healthcare companion at your fingertips</p>
        </div>

        {/* Health Status Card */}
        <Card className="mb-8 border-0 shadow-lg bg-gradient-to-br from-teal-500 to-blue-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-teal-100 mb-1">Health Status</p>
                <h3 className="text-2xl font-bold">All Systems Normal</h3>
                <p className="text-teal-100 mt-2">No pending alerts</p>
              </div>
              <Activity className="w-16 h-16 text-white/30" />
            </div>
          </CardContent>
        </Card>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <Link key={index} to={createPageUrl(feature.page)}>
              <Card className="group hover:shadow-2xl transition-all duration-300 border-0 bg-white/80 backdrop-blur cursor-pointer h-full">
                <CardHeader>
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-lg`}>
                    <feature.icon className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-xl">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 mb-4">{feature.description}</p>
                  <div className="flex items-center text-teal-600 font-medium group-hover:translate-x-2 transition-transform">
                    Open <ArrowRight className="w-4 h-4 ml-1" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {/* Quick Actions */}
        <Card className="mt-8 border-0 shadow-lg bg-white/80 backdrop-blur">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Link to={createPageUrl('EmergencySOS')}>
              <Button className="bg-red-600 hover:bg-red-700">
                <AlertCircle className="w-4 h-4 mr-2" />
                Emergency SOS
              </Button>
            </Link>
            <Link to={createPageUrl('AIAssistant')}>
              <Button variant="outline">
                <MessageCircle className="w-4 h-4 mr-2" />
                Talk to AI
              </Button>
            </Link>
            <Link to={createPageUrl('MedicalRecords')}>
              <Button variant="outline">
                <FileText className="w-4 h-4 mr-2" />
                View Records
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}