'use client';
import { useState, useEffect, useRef } from 'react';
import { useLocale } from 'next-intl';
import { farmer as farmerApi, mediaUrl } from '../../../../lib/api';
import { useAuth } from '../../../../context/AuthContext';
import api from '../../../../lib/api';
import toast from 'react-hot-toast';
import { Upload, Loader } from 'lucide-react';

export default function FarmerProfilePage() {
  const locale = useLocale();
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [form, setForm] = useState({
    farm_name: '', farm_location: '', farm_description: '', farm_bio: '', phone: '',
  });

  useEffect(() => {
    if (!user) return;
    farmerApi.profile()
      .then(r => {
        const p = r.data;
        setProfile(p);
        setForm({
          farm_name: p.farm_name || '',
          farm_location: p.farm_location || '',
          farm_description: p.farm_description || '',
          farm_bio: p.farm_bio || '',
          phone: p.phone || '',
        });
        if (p.profile_image) setImagePreview(mediaUrl(p.profile_image));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      // Upload image first if changed
      if (imageFile) {
        const formData = new FormData();
        formData.append('image', imageFile);
        await api.post('/api/uploads/farm-image', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      await farmerApi.updateProfile(form);
      toast.success('Profile updated!');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="max-w-xl mx-auto px-4 py-8"><div className="card h-64 animate-pulse" /></div>;

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Farm Profile</h1>

      {profile?.is_verified === false && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800 mb-6">
          Your farm is pending admin verification.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Profile image */}
        <div className="card p-5">
          <h2 className="font-semibold mb-3">Farm Profile Image</h2>
          <label className="cursor-pointer inline-block">
            {imagePreview ? (
              <img src={imagePreview} alt="Farm" className="w-32 h-32 object-cover rounded-xl border-2 border-gray-200" />
            ) : (
              <div className="w-32 h-32 border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center text-gray-400 hover:border-primary-400">
                <Upload className="w-6 h-6 mb-1" />
                <span className="text-xs">Upload photo</span>
              </div>
            )}
            <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
          </label>
        </div>

        {/* Farm details */}
        <div className="card p-5 space-y-4">
          <h2 className="font-semibold">Farm Details</h2>
          {[
            { key: 'farm_name', label: 'Farm Name', placeholder: 'e.g. Mənzər Ferması' },
            { key: 'farm_location', label: 'Location', placeholder: 'e.g. Quba, Azerbaijan' },
            { key: 'phone', label: 'Phone', placeholder: '+994 XX XXX XX XX' },
          ].map(({ key, label, placeholder }) => (
            <div key={key}>
              <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
              <input value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} className="input" placeholder={placeholder} />
            </div>
          ))}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">About Your Farm</label>
            <textarea value={form.farm_description} onChange={e => setForm(f => ({ ...f, farm_description: e.target.value }))} rows={3} className="input resize-none" placeholder="A short public description of your farm..." />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Farm Story</label>
            <textarea value={form.farm_bio} onChange={e => setForm(f => ({ ...f, farm_bio: e.target.value }))} rows={4} className="input resize-none" placeholder="Tell buyers about your practices and what makes your products special..." />
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary w-full flex items-center justify-center gap-2">
          {saving ? <><Loader className="w-4 h-4 animate-spin" /> Saving...</> : 'Save Profile'}
        </button>
      </form>
    </div>
  );
}
