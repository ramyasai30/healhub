import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Share2, Copy, XCircle, FileText, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { createPageUrl } from '@/utils';

export default function SharedRecords({ user, refreshKey, onUpdate }) {
  const [sharedRecords, setSharedRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSharedRecords();
  }, [user, refreshKey]);

  const loadSharedRecords = async () => {
    try {
      const records = await base44.entities.MedicalRecord.filter(
        { user_id: user.id, is_shared: true },
        '-shared_at'
      );
      setSharedRecords(records);
    } catch (err) {
      toast.error('Failed to load shared records');
    } finally {
      setLoading(false);
    }
  };

  const copyShareLink = async (record) => {
    const shareUrl = `${window.location.origin}${createPageUrl('ViewRecord')}?token=${record.share_token}`;
    await navigator.clipboard.writeText(shareUrl);
    toast.success('Share link copied!');
  };

  const revokeShare = async (record) => {
    try {
      await base44.entities.MedicalRecord.update(record.id, {
        is_shared: false,
        share_token: null,
        shared_at: null
      });
      toast.success('Share link revoked');
      loadSharedRecords();
      if (onUpdate) onUpdate();
    } catch (err) {
      toast.error('Failed to revoke share');
    }
  };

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
      <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Share2 className="w-5 h-5" />
            Active Shared Links ({sharedRecords.length})
          </CardTitle>
        </CardHeader>
      </Card>

      {sharedRecords.length === 0 ? (
        <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
          <CardContent className="text-center py-12">
            <Share2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600">No shared records</p>
            <p className="text-sm text-gray-500 mt-2">Share records to grant access to others</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {sharedRecords.map(record => (
            <Card key={record.id} className="border-0 shadow-lg bg-white/80 backdrop-blur">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start gap-3 flex-1">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <FileText className="w-5 h-5 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 mb-1">{record.title}</h3>
                      <Badge variant="outline" className="text-green-600 border-green-200 mb-2">
                        Publicly Accessible
                      </Badge>
                      <p className="text-sm text-gray-600">
                        Shared on {format(new Date(record.shared_at), 'MMM d, yyyy h:mm a')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-3 mb-3">
                  <p className="text-xs text-gray-500 mb-1">Share Link:</p>
                  <p className="text-sm text-gray-700 break-all font-mono">
                    {window.location.origin}{createPageUrl('ViewRecord')}?token={record.share_token}
                  </p>
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyShareLink(record)}
                  >
                    <Copy className="w-4 h-4 mr-1" />
                    Copy Link
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.open(`${createPageUrl('ViewRecord')}?token=${record.share_token}`, '_blank')}
                  >
                    <ExternalLink className="w-4 h-4 mr-1" />
                    Preview
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => revokeShare(record)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <XCircle className="w-4 h-4 mr-1" />
                    Revoke Access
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