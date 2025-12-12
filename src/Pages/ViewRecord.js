import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileText, Download, Eye, Calendar, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

export default function ViewRecord() {
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadRecord();
  }, []);

  const loadRecord = async () => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const token = urlParams.get('token');

      if (!token) {
        setError('Invalid or missing share token');
        setLoading(false);
        return;
      }

      const records = await base44.entities.MedicalRecord.filter({
        share_token: token,
        is_shared: true
      });

      if (records.length === 0) {
        setError('Record not found or access has been revoked');
        setLoading(false);
        return;
      }

      setRecord(records[0]);
    } catch (err) {
      setError('Failed to load record');
    } finally {
      setLoading(false);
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-blue-50 to-indigo-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full border-0 shadow-lg">
          <CardContent className="text-center py-12">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Access Denied</h2>
            <p className="text-gray-600">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-blue-50 to-indigo-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <Card className="border-0 shadow-2xl bg-white/90 backdrop-blur">
          <CardHeader className="border-b">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center">
                <FileText className="w-7 h-7 text-indigo-600" />
              </div>
              <div>
                <CardTitle className="text-2xl">{record.title}</CardTitle>
                <p className="text-sm text-gray-600 mt-1">Shared Medical Record</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-8 space-y-6">
            {/* Info */}
            <div className="flex flex-wrap items-center gap-3">
              <Badge className={getTypeColor(record.record_type)}>
                {record.record_type.replace(/_/g, ' ')}
              </Badge>
              {record.record_date && (
                <div className="flex items-center gap-1 text-sm text-gray-600">
                  <Calendar className="w-4 h-4" />
                  <span>{format(new Date(record.record_date), 'MMMM d, yyyy')}</span>
                </div>
              )}
            </div>

            {/* Description */}
            {record.description && (
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Description</h3>
                <p className="text-gray-700">{record.description}</p>
              </div>
            )}

            {/* File Preview */}
            <div>
              <h3 className="font-semibold text-gray-900 mb-3">Document</h3>
              {record.file_url.match(/\.(jpg|jpeg|png|gif)$/i) ? (
                <img
                  src={record.file_url}
                  alt={record.title}
                  className="w-full rounded-lg border border-gray-200"
                />
              ) : record.file_url.match(/\.pdf$/i) ? (
                <iframe
                  src={record.file_url}
                  className="w-full h-[600px] rounded-lg border border-gray-200"
                  title={record.title}
                />
              ) : (
                <div className="text-center p-12 border-2 border-dashed border-gray-300 rounded-lg">
                  <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">Preview not available for this file type</p>
                  <Button onClick={() => window.open(record.file_url, '_blank')}>
                    <Download className="w-4 h-4 mr-2" />
                    Download File
                  </Button>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4 border-t">
              <Button
                onClick={() => window.open(record.file_url, '_blank')}
                className="bg-indigo-600 hover:bg-indigo-700"
              >
                <Eye className="w-4 h-4 mr-2" />
                View Full Size
              </Button>
              <Button
                onClick={() => {
                  const link = document.createElement('a');
                  link.href = record.file_url;
                  link.download = record.title;
                  link.click();
                }}
                variant="outline"
              >
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
            </div>

            {/* Footer */}
            <div className="text-center pt-6 border-t">
              <p className="text-sm text-gray-500">
                Shared on {format(new Date(record.shared_at), 'MMMM d, yyyy')}
              </p>
              <p className="text-xs text-gray-400 mt-2">
                This is a shared medical record. Please handle with care and respect privacy.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}