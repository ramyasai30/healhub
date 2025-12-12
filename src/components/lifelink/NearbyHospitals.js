import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Building2, MapPin, Navigation, ExternalLink, Search } from 'lucide-react';
import { toast } from 'sonner';

export default function NearbyHospitals({ user }) {
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState(null);
  const [searchLocation, setSearchLocation] = useState('');

  useEffect(() => {
    if (user?.location) {
      setUserLocation(user.location);
      setSearchLocation(user.location.address || '');
      searchNearbyHospitals(user.location);
    } else {
      getCurrentLocation();
    }
  }, [user]);

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setUserLocation(location);
          searchNearbyHospitals(location);
        },
        (err) => {
          toast.error('Unable to get your location');
          setLoading(false);
        }
      );
    }
  };

  const searchNearbyHospitals = async (location) => {
    setLoading(true);
    try {
      // Search hospitals near the specified coordinates with proper radius
      const radius = 0.1; // approximately 10km radius
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=hospital&viewbox=${location.lng - radius},${location.lat + radius},${location.lng + radius},${location.lat - radius}&bounded=1&limit=50`
      );
      const data = await response.json();
      
      // Filter and sort by actual distance
      const hospitalsWithDistance = data.map(hospital => ({
        ...hospital,
        distance: calculateDistance(
          location.lat,
          location.lng,
          parseFloat(hospital.lat),
          parseFloat(hospital.lon)
        )
      })).sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance));
      
      setHospitals(hospitalsWithDistance.slice(0, 20));
    } catch (err) {
      toast.error('Failed to find nearby hospitals');
    } finally {
      setLoading(false);
    }
  };

  const searchByAddress = async () => {
    if (!searchLocation) return;
    
    setLoading(true);
    try {
      // Geocode the address with better parameters
      const geoResponse = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchLocation)}&limit=1&addressdetails=1`
      );
      const geoData = await geoResponse.json();
      
      if (geoData.length === 0) {
        toast.error('Location not found. Please try a different search term.');
        setLoading(false);
        return;
      }
      
      const location = {
        lat: parseFloat(geoData[0].lat),
        lng: parseFloat(geoData[0].lon),
        display_name: geoData[0].display_name
      };
      
      setUserLocation(location);
      setSearchLocation(geoData[0].display_name);
      await searchNearbyHospitals(location);
    } catch (err) {
      toast.error('Failed to search location');
      setLoading(false);
    }
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return (R * c).toFixed(1);
  };

  const openInMaps = (hospital) => {
    const url = `https://www.google.com/maps/search/?api=1&query=${hospital.lat},${hospital.lon}`;
    window.open(url, '_blank');
  };

  if (loading) {
    return (
      <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
        <CardContent className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-red-500 border-t-transparent mx-auto"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            Nearby Hospitals ({hospitals.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              placeholder="Enter location to search..."
              value={searchLocation}
              onChange={(e) => setSearchLocation(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && searchByAddress()}
            />
            <Button onClick={searchByAddress} disabled={loading}>
              <Search className="w-4 h-4 mr-2" />
              Search
            </Button>
            <Button onClick={getCurrentLocation} variant="outline" disabled={loading}>
              <Navigation className="w-4 h-4 mr-2" />
              My Location
            </Button>
          </div>
        </CardContent>
      </Card>

      {hospitals.length === 0 ? (
        <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
          <CardContent className="text-center py-12">
            <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600">No hospitals found nearby</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {hospitals.map((hospital, index) => (
            <Card key={index} className="border-0 shadow-lg bg-white/80 backdrop-blur hover:shadow-xl transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="font-bold text-lg text-gray-900 mb-2">
                      {hospital.display_name?.split(',')[0] || 'Hospital'}
                    </h3>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        <span className="line-clamp-2">{hospital.display_name}</span>
                      </div>
                      {userLocation && (
                        <div className="flex items-center gap-2">
                          <Navigation className="w-4 h-4" />
                          <span>
                            {calculateDistance(
                              userLocation.lat,
                              userLocation.lng,
                              parseFloat(hospital.lat),
                              parseFloat(hospital.lon)
                            )} km away
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  <Building2 className="w-8 h-8 text-blue-500" />
                </div>

                <Button 
                  onClick={() => openInMaps(hospital)}
                  variant="outline"
                  className="w-full"
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Open in Maps
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}