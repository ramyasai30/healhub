import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, MapPin, Phone, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function SOSButton({ user }) {
  const [activating, setActivating] = useState(false);
  const [location, setLocation] = useState(null);

  const activateSOS = async () => {
    if (!window.confirm('This will send emergency alerts to your emergency contacts. Continue?')) {
      return;
    }

    setActivating(true);

    try {
      // Get current location
      let currentLocation = user?.location;
      
      if (navigator.geolocation) {
        try {
          const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject);
          });
          
          const { latitude, longitude } = position.coords;
          
          // Get address
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await response.json();
          
          currentLocation = {
            lat: latitude,
            lng: longitude,
            address: data.display_name || `${latitude}, ${longitude}`
          };
          
          setLocation(currentLocation);
        } catch (err) {
          console.log('Could not get current location, using profile location');
        }
      }

      // Send alerts to emergency contacts
      const contacts = user?.emergency_contacts || [];
      
      if (contacts.length === 0) {
        toast.error('No emergency contacts configured. Please add contacts first.');
        setActivating(false);
        return;
      }

      const locationText = currentLocation 
        ? `Location: ${currentLocation.address}\nMap: https://www.google.com/maps?q=${currentLocation.lat},${currentLocation.lng}`
        : 'Location not available';

      // Send email to all contacts
      for (const contact of contacts) {
        if (contact.email) {
          await base44.integrations.Core.SendEmail({
            to: contact.email,
            subject: '🚨 EMERGENCY ALERT - HealthHub SOS',
            body: `EMERGENCY ALERT!\n\n${user.full_name} has activated an emergency SOS alert.\n\n${locationText}\n\nContact: ${user.phone || user.email}\n\nPlease respond immediately.\n\nHealthHub Emergency System`
          });
        }
      }

      toast.success('Emergency alerts sent to all contacts!');
      
    } catch (err) {
      toast.error('Failed to send emergency alerts');
    } finally {
      setActivating(false);
    }
  };

  const callEmergencyServices = () => {
    window.open('tel:911', '_self');
  };

  return (
    <div className="space-y-6">
      <Alert className="bg-red-50 border-red-200 text-red-800">
        <AlertCircle className="w-5 h-5" />
        <AlertDescription>
          <strong>Emergency SOS</strong> will alert your emergency contacts with your current location. 
          Use only in real emergencies.
        </AlertDescription>
      </Alert>

      {/* Main SOS Button */}
      <Card className="border-0 shadow-2xl bg-gradient-to-br from-red-600 to-orange-500 text-white">
        <CardContent className="p-12 text-center">
          <AlertCircle className="w-24 h-24 mx-auto mb-6 animate-pulse" />
          <h2 className="text-3xl font-bold mb-4">Emergency SOS</h2>
          <p className="text-red-100 mb-8">
            Press and hold to activate emergency protocol
          </p>
          <Button
            onClick={activateSOS}
            disabled={activating}
            size="lg"
            className="w-full md:w-auto px-12 py-8 text-2xl font-bold bg-white text-red-600 hover:bg-red-50 shadow-xl"
          >
            {activating ? 'ACTIVATING...' : 'ACTIVATE SOS'}
          </Button>
        </CardContent>
      </Card>

      {/* Emergency Services */}
      <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5" />
            Emergency Services
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button
            onClick={callEmergencyServices}
            className="w-full bg-red-600 hover:bg-red-700 text-lg py-6"
          >
            <Phone className="w-5 h-5 mr-2" />
            Call 911
          </Button>
          
          <div className="grid md:grid-cols-3 gap-3">
            <Button variant="outline" className="w-full" onClick={() => window.open('tel:911')}>
              Police
            </Button>
            <Button variant="outline" className="w-full" onClick={() => window.open('tel:911')}>
              Fire Department
            </Button>
            <Button variant="outline" className="w-full" onClick={() => window.open('tel:911')}>
              Ambulance
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Info Card */}
      <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
        <CardContent className="p-6">
          <h3 className="font-semibold text-gray-900 mb-3">What happens when you activate SOS?</h3>
          <ul className="space-y-2 text-sm text-gray-600">
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
              <span>Your current location is captured and shared</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
              <span>All emergency contacts receive immediate alerts via email</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
              <span>Location map link is sent for quick navigation</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
              <span>Your contact information is shared with responders</span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}