import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, UserPlus, Mail, Phone, User } from 'lucide-react';
import { toast } from 'sonner';

export default function EmergencyContacts({ user }) {
  const [contacts, setContacts] = useState(user?.emergency_contacts || []);
  const [adding, setAdding] = useState(false);
  const [newContact, setNewContact] = useState({
    name: '',
    phone: '',
    email: '',
    relation: ''
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setContacts(user?.emergency_contacts || []);
  }, [user]);

  const addContact = () => {
    if (!newContact.name || !newContact.email) {
      toast.error('Name and email are required');
      return;
    }

    const updated = [...contacts, newContact];
    saveContacts(updated);
    
    setNewContact({ name: '', phone: '', email: '', relation: '' });
    setAdding(false);
  };

  const removeContact = (index) => {
    const updated = contacts.filter((_, i) => i !== index);
    saveContacts(updated);
  };

  const saveContacts = async (updated) => {
    setSaving(true);
    try {
      await base44.auth.updateMe({ emergency_contacts: updated });
      setContacts(updated);
      toast.success('Emergency contacts updated');
    } catch (err) {
      toast.error('Failed to update contacts');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-lg bg-white/80 backdrop-blur">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="w-5 h-5" />
              Emergency Contacts ({contacts.length})
            </CardTitle>
            {!adding && (
              <Button onClick={() => setAdding(true)} size="sm">
                <Plus className="w-4 h-4 mr-1" />
                Add Contact
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* Add Contact Form */}
          {adding && (
            <div className="mb-6 p-4 border-2 border-dashed border-gray-300 rounded-lg">
              <h3 className="font-semibold text-gray-900 mb-4">Add New Contact</h3>
              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div>
                  <Label>Name *</Label>
                  <Input
                    value={newContact.name}
                    onChange={(e) => setNewContact({...newContact, name: e.target.value})}
                    className="mt-1"
                    placeholder="John Doe"
                  />
                </div>
                <div>
                  <Label>Relation</Label>
                  <Input
                    value={newContact.relation}
                    onChange={(e) => setNewContact({...newContact, relation: e.target.value})}
                    className="mt-1"
                    placeholder="Father, Friend, etc."
                  />
                </div>
                <div>
                  <Label>Email *</Label>
                  <Input
                    type="email"
                    value={newContact.email}
                    onChange={(e) => setNewContact({...newContact, email: e.target.value})}
                    className="mt-1"
                    placeholder="john@example.com"
                  />
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input
                    type="tel"
                    value={newContact.phone}
                    onChange={(e) => setNewContact({...newContact, phone: e.target.value})}
                    className="mt-1"
                    placeholder="+1234567890"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={addContact} disabled={saving}>
                  Add Contact
                </Button>
                <Button onClick={() => setAdding(false)} variant="outline">
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {/* Contacts List */}
          {contacts.length === 0 ? (
            <div className="text-center py-12">
              <UserPlus className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">No emergency contacts added yet</p>
              <p className="text-sm text-gray-500 mt-2">Add contacts who should be notified in emergencies</p>
            </div>
          ) : (
            <div className="space-y-3">
              {contacts.map((contact, index) => (
                <div key={index} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-gray-900">{contact.name}</h3>
                        {contact.relation && (
                          <Badge variant="outline" className="text-xs">
                            {contact.relation}
                          </Badge>
                        )}
                      </div>
                      <div className="space-y-1 text-sm text-gray-600">
                        {contact.email && (
                          <div className="flex items-center gap-2">
                            <Mail className="w-4 h-4" />
                            <span>{contact.email}</span>
                          </div>
                        )}
                        {contact.phone && (
                          <div className="flex items-center gap-2">
                            <Phone className="w-4 h-4" />
                            <span>{contact.phone}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeContact(index)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}