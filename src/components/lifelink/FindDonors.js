import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Heart, MapPin, Phone, Mail, Navigation, Search } from 'lucide-react';
import { toast } from 'sonner';

const BLOOD_COMPATIBILITY = {
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'A-': ['A-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'AB+': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
  'AB-': ['A-', 'B-', 'AB-', 'O-'],
  'O+': ['O+', 'O-'],
  'O-': ['O-']
};

export default function FindDonors({ user }) {
  const [donors, setDonors] = useState([]);
  const [filteredDonors, setFilteredDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchBloodGroup, setSearchBloodGroup] = useState('');
  const [searchLocation, setSearchLocation] = useState('');
  const [userLocation, setUserLocation] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [searchingLocation, setSearchingLocation] = useState(false);

  useEffect(() => {
    loadDonors();
    if (user?.location) {
      setUserLocation(user.location);
    }
  }, [user]);

  useEffect(() => {
    filterDonors();
  }, [searchBloodGroup, donors, userLocation]);

  const filterDonors = () => {
    let filtered = donors;
    
    if (searchBloodGroup) {
      const compatible = BLOOD_COMPATIBILITY[searchBloodGroup] || [];
      filtered = filtered.filter(d => compatible.includes(d.blood_group));
    }
    
    if (userLocation) {
      // Calculate distance and sort by nearest
      filtered = filtered.map(d => ({
        ...d,
        distance: d.location?.lat && d.location?.lng 
          ? calculateDistance(userLocation.lat, userLocation.lng, d.location.lat, d.location.lng)
          : 999999
      })).sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance));
    }
    
    setFilteredDonors(filtered);
  };

  const loadDonors = async () => {
    try {
      const allUsers = await base44.entities.User.list();
      const availableDonors = allUsers.filter(u => u.is_donor && u.donor_available);
      setDonors(availableDonors);
      setFilteredDonors(availableDonors);
    } catch (err) {
      toast.error('Failed to load donors');
    } finally {
      setLoading(false);
    }
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return (R * c).toFixed(1);
  };

  const searchByLocation = async () => {
    if (!searchLocation) return;
    
    setSearchingLocation(true);
    try {
      const geoResponse = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchLocation)}&limit=1&addressdetails=1`
      );
      const geoData = await geoResponse.json();
      
      if (geoData.length === 0) {
        toast.error('Location not found');
        setSearchingLocation(false);
        return;
      }
      
      const location = {
        lat: parseFloat(geoData[0].lat),
        lng: parseFloat(geoData[0].lon),
        address: geoData[0].display_name
      };
      
      setUserLocation(location);
      
      // Search nearby hospitals
      const radius = 0.1;
      const hospitalResponse = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=hospital&viewbox=${location.lng - radius},${location.lat + radius},${location.lng + radius},${location.lat - radius}&bounded=1&limit=10`
      );
      const hospitalData = await hospitalResponse.json();
      
      const hospitalsWithDistance = hospitalData.map(h => ({
        ...h,
        distance: calculateDistance(location.lat, location.lng, parseFloat(h.lat), parseFloat(h.lon))
      })).sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance));
      
      setHospitals(hospitalsWithDistance);
      toast.success('Location updated!');
    } catch (err) {
      toast.error('Failed to search location');
    } finally {
      setSearchingLocation(false);
    }
  };

  const sendRequest = async (donor) => {
    try {
      await base44.integrations.Core.SendEmail({
        to: donor.email,
        subject: 'Blood Donation Request - HealthHub',
        body: `Hello ${donor.full_name},\n\nA blood donation request has been made for blood group ${searchBloodGroup || 'your blood group'}.\n\nRequester: ${user.full_name}\nContact: ${user.email}\nPhone: ${user.phone || 'Not provided'}\n\nPlease respond if you're able to help.\n\nThank you for being a life saver!\n\nHealthHub Team`
      });
      toast.success('Request sent to donor!');
    } catch (err) {
      toast.error('Failed to send request');
    }
  };

  return (
    <div className="space-y-6">
      {/* Search Controls */}
      <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="w-5 h-5" />
            Find Blood Donors
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Blood Group</label>
              <Select value={searchBloodGroup} onValueChange={setSearchBloodGroup}>
                <SelectTrigger>
                  <SelectValue placeholder="Select blood group needed" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>All Blood Groups</SelectItem>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => (
                    <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Search Location</label>
              <div className="flex gap-2">
                <Input
                  value={searchLocation}
                  onChange={(e) => setSearchLocation(e.target.value)}
                  placeholder="e.g., Vijayawada, Andhra Pradesh"
                  onKeyPress={(e) => e.key === 'Enter' && searchByLocation()}
                />
                <Button 
                  onClick={searchByLocation}
                  disabled={searchingLocation || !searchLocation}
                  size="icon"
                  variant="outline"
                >
                  <Search className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
          
          {userLocation && (
            <div className="flex items-center gap-2 text-sm text-gray-600 bg-green-50 p-2 rounded">
              <MapPin className="w-4 h-4 text-green-600" />
              <span>Searching near: {userLocation.address || searchLocation}</span>
            </div>
          )}
          
          {searchBloodGroup && (
            <p className="text-sm text-gray-600">
              Compatible donors: {BLOOD_COMPATIBILITY[searchBloodGroup]?.join(', ')}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Nearby Hospitals */}
      {hospitals.length > 0 && (
        <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-blue-600" />
              Nearby Hospitals ({hospitals.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              {hospitals.slice(0, 5).map((hospital, idx) => (
                <div key={idx} className="flex items-start justify-between p-3 bg-blue-50 rounded-lg">
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900">{hospital.display_name?.split(',')[0]}</h4>
                    <p className="text-xs text-gray-600 mt-1 line-clamp-2">{hospital.display_name}</p>
                    <p className="text-sm text-blue-600 mt-1">{hospital.distance} km away</p>
                  </div>
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${hospital.lat},${hospital.lon}`, '_blank')}
                  >
                    Directions
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Donors List */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-red-500 border-t-transparent mx-auto"></div>
        </div>
      ) : filteredDonors.length === 0 ? (
        <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
          <CardContent className="text-center py-12">
            <Heart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600">No available donors found</p>
            <p className="text-sm text-gray-500 mt-2">Try searching a different location or blood group</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {filteredDonors.map(donor => (
            <Card key={donor.id} className="border-0 shadow-lg bg-white/80 backdrop-blur hover:shadow-xl transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-bold text-lg text-gray-900">{donor.full_name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge className="bg-red-100 text-red-700 border-red-200">
                        {donor.blood_group}
                      </Badge>
                      <Badge variant="outline" className="text-green-600 border-green-200">
                        Available
                      </Badge>
                    </div>
                  </div>
                  <Heart className="w-8 h-8 text-red-500" fill="currentColor" />
                </div>

                <div className="space-y-2 text-sm text-gray-600 mb-4">
                  {donor.location?.address && (
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span className="line-clamp-2">{donor.location.address}</span>
                    </div>
                  )}
                  {userLocation && donor.location?.lat && donor.location?.lng && (
                    <div className="flex items-center gap-2">
                      <Navigation className="w-4 h-4" />
                      <span className="font-semibold text-red-600">
                        {donor.distance} km away
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button 
                    onClick={() => sendRequest(donor)}
                    className="flex-1 bg-red-600 hover:bg-red-700"
                  >
                    Request Donation
                  </Button>
                  {donor.phone && (
                    <Button variant="outline" size="icon" asChild>
                      <a href={`tel:${donor.phone}`}>
                        <Phone className="w-4 h-4" />
                      </a>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}