import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { FileText, Download, Share2, Eye, Trash2, Calendar, Search } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

export default function RecordsList({ user, refreshKey }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadRecords();
  }, [user, refreshKey]);

  const loadRecords = async () => {
    try {
      const myRecords = await base44.entities.MedicalRecord.filter(
        { user_id: user.id },
        '-created_date'
      );
      setRecords(myRecords);
    } catch (err) {
      toast.error('Failed to load records');
    } finally {
      setLoading(false);
    }
  };

  const shareRecord = async (record) => {
    try {
      const shareToken = `share_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      await base44.entities.MedicalRecord.update(record.id, {
        is_shared: true,
        share_token: shareToken,
        shared_at: new Date().toISOString()
      });

      const shareUrl = `${window.location.origin}${createPageUrl('ViewRecord')}?token=${shareToken}`;
      
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Share link copied to clipboard!');
      
      loadRecords();
    } catch (err) {
      toast.error('Failed to share record');
    }
  };

  const deleteRecord = async (recordId) => {
    if (!window.confirm('Are you sure you want to delete this record?')) {
      return;
    }

    try {
      await base44.entities.MedicalRecord.delete(recordId);
      toast.success('Record deleted');
      loadRecords();
    } catch (err) {
      toast.error('Failed to delete record');
    }
  };

  const getTypeColor = (type) => {
    const colors = {
      lab_report: 'bg-blue-100 text-blue-700 border-blue-200',
      prescription: 'bg-green-100 text-green-700 border-green-200',
      scan: 'bg-purple-100 text-purple-700 border-purple-200',
      vaccination: 'bg-pink-100 text-pink-700 border-pink-200',
      other: 'bg-gray-100 text-gray-700 border-gray-200'
    };
    return colors[type] || colors.other;
  };

  const filteredRecords = records.filter(record =>
    record.title.toLowerCase().includes(search.toLowerCase()) ||
    record.description?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
        <CardContent className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-500 border-t-transparent mx-auto"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search */}
      <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
              placeholder="Search records..."
            />
          </div>
        </CardContent>
      </Card>

      {/* Records */}
      {filteredRecords.length === 0 ? (
        <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
          <CardContent className="text-center py-12">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600">
              {search ? 'No records found' : 'No medical records yet'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredRecords.map(record => (
            <Card key={record.id} className="border-0 shadow-lg bg-white/80 backdrop-blur hover:shadow-xl transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start gap-3 flex-1">
                    <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <FileText className="w-6 h-6 text-indigo-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 mb-1">{record.title}</h3>
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <Badge className={getTypeColor(record.record_type)}>
                          {record.record_type.replace(/_/g, ' ')}
                        </Badge>
                        {record.is_shared && (
                          <Badge variant="outline" className="text-green-600 border-green-200">
                            Shared
                          </Badge>
                        )}
                      </div>
                      {record.description && (
                        <p className="text-sm text-gray-600 mb-2">{record.description}</p>
                      )}
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        {record.record_date && (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {format(new Date(record.record_date), 'MMM d, yyyy')}
                          </span>
                        )}
                        <span>Uploaded {format(new Date(record.created_date), 'MMM d, yyyy')}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.open(record.file_url, '_blank')}
                  >
                    <Eye className="w-4 h-4 mr-1" />
                    View
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.open(record.file_url, '_blank')}
                  >
                    <Download className="w-4 h-4 mr-1" />
                    Download
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => shareRecord(record)}
                  >
                    <Share2 className="w-4 h-4 mr-1" />
                    {record.is_shared ? 'Copy Link' : 'Share'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => deleteRecord(record.id)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4 mr-1" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}