import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Upload, FileText, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function UploadRecord({ user, onSuccess }) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    record_type: 'lab_report',
    record_date: ''
  });
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (selectedFile.size > 10 * 1024 * 1024) {
        toast.error('File size must be less than 10MB');
        return;
      }
      setFile(selectedFile);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!file) {
      toast.error('Please select a file');
      return;
    }

    setUploading(true);

    try {
      // Upload file
      const uploadResult = await base44.integrations.Core.UploadFile({ file });
      
      // Create record
      await base44.entities.MedicalRecord.create({
        ...formData,
        user_id: user.id,
        file_url: uploadResult.file_url,
        is_shared: false
      });

      toast.success('Record uploaded successfully!');
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        record_type: 'lab_report',
        record_date: ''
      });
      setFile(null);
      
      if (onSuccess) onSuccess();
    } catch (err) {
      toast.error('Failed to upload record');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="w-5 h-5" />
          Upload Medical Record
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Title *</Label>
            <Input
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              className="mt-1"
              placeholder="e.g., Blood Test Results"
              required
            />
          </div>

          <div>
            <Label>Record Type *</Label>
            <Select 
              value={formData.record_type} 
              onValueChange={(val) => setFormData({...formData, record_type: val})}
            >
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="lab_report">Lab Report</SelectItem>
                <SelectItem value="prescription">Prescription</SelectItem>
                <SelectItem value="scan">Scan/X-Ray</SelectItem>
                <SelectItem value="vaccination">Vaccination Record</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Record Date</Label>
            <Input
              type="date"
              value={formData.record_date}
              onChange={(e) => setFormData({...formData, record_date: e.target.value})}
              className="mt-1"
            />
          </div>

          <div>
            <Label>Description</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              className="mt-1"
              rows={3}
              placeholder="Additional notes about this record..."
            />
          </div>

          <div>
            <Label>File * (PDF, PNG, JPG - Max 10MB)</Label>
            <div className="mt-1">
              <label className="flex items-center justify-center w-full h-32 px-4 transition bg-white border-2 border-gray-300 border-dashed rounded-lg appearance-none cursor-pointer hover:border-indigo-400 focus:outline-none">
                <div className="flex flex-col items-center space-y-2">
                  {file ? (
                    <>
                      <FileText className="w-8 h-8 text-indigo-600" />
                      <span className="font-medium text-gray-600">{file.name}</span>
                      <span className="text-xs text-gray-500">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-8 h-8 text-gray-400" />
                      <span className="font-medium text-gray-600">
                        Click to upload or drag and drop
                      </span>
                      <span className="text-xs text-gray-500">
                        PDF, PNG, JPG up to 10MB
                      </span>
                    </>
                  )}
                </div>
                <input
                  type="file"
                  className="hidden"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={handleFileChange}
                />
              </label>
            </div>
          </div>

          <Button 
            type="submit" 
            disabled={uploading}
            className="w-full bg-indigo-600 hover:bg-indigo-700"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Upload Record
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}