'use client';
import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import Image from 'next/image';
import { farmer as farmerApi, mediaUrl } from '../../../../lib/api';
import { useAuth } from '../../../../context/AuthContext';
import api from '../../../../lib/api';
import toast from 'react-hot-toast';
import { Upload, Loader } from 'lucide-react';
import { AzerbaijanLocationSelect } from '../../../../lib/azerbaijanLocations';

const copy = {
  en: { updated: 'Profile updated!', failed: 'Failed to update profile', title: 'Seller Contact Profile', subtitle: 'Buyers will use these public details to contact you directly about your listings.', pending: 'Your farm is pending admin verification.', image: 'Farm Profile Image', imageAlt: 'Farm profile', upload: 'Upload photo', details: 'Public Seller Details', farmName: 'Farm Name', farmPlaceholder: 'e.g. Mountain Farm', phone: 'Public Phone / WhatsApp *', location: 'City or district', email: 'Public Contact Email', emailHelp: 'This is your sign-in email and appears on public listings.', about: 'About Your Farm', aboutPlaceholder: 'A short public description of your farm...', story: 'Farm Story', storyPlaceholder: 'Tell buyers about your practices and what makes your products special...', saving: 'Saving...', save: 'Save Public Contact Profile' },
  az: { updated: 'Profil yeniləndi!', failed: 'Profili yeniləmək mümkün olmadı', title: 'Satıcı əlaqə profili', subtitle: 'Alıcılar elanlarınız barədə sizinlə birbaşa əlaqə saxlamaq üçün bu ictimai məlumatlardan istifadə edəcəklər.', pending: 'Təsərrüfatınız admin təsdiqini gözləyir.', image: 'Təsərrüfat profil şəkli', imageAlt: 'Təsərrüfat profili', upload: 'Şəkil yüklə', details: 'İctimai satıcı məlumatları', farmName: 'Təsərrüfat adı', farmPlaceholder: 'məs. Dağ Ferması', phone: 'İctimai telefon / WhatsApp *', location: 'Şəhər və ya rayon', email: 'İctimai əlaqə e-poçtu', emailHelp: 'Bu, giriş e-poçtunuzdur və ictimai elanlarda görünür.', about: 'Təsərrüfatınız haqqında', aboutPlaceholder: 'Təsərrüfatınızın qısa ictimai təsviri...', story: 'Təsərrüfat hekayəsi', storyPlaceholder: 'İstehsal üsullarınız və məhsullarınızı xüsusi edən cəhətlər barədə danışın...', saving: 'Saxlanılır...', save: 'İctimai əlaqə profilini saxla' },
  ru: { updated: 'Профиль обновлён!', failed: 'Не удалось обновить профиль', title: 'Контактный профиль продавца', subtitle: 'Покупатели будут использовать эти публичные данные, чтобы напрямую связываться с вами по объявлениям.', pending: 'Хозяйство ожидает подтверждения администратора.', image: 'Фотография хозяйства', imageAlt: 'Профиль хозяйства', upload: 'Загрузить фото', details: 'Публичные данные продавца', farmName: 'Название хозяйства', farmPlaceholder: 'например, Горная ферма', phone: 'Публичный телефон / WhatsApp *', location: 'Город или район', email: 'Публичная электронная почта', emailHelp: 'Это адрес для входа; он отображается в публичных объявлениях.', about: 'О хозяйстве', aboutPlaceholder: 'Краткое публичное описание хозяйства...', story: 'История хозяйства', storyPlaceholder: 'Расскажите о методах работы и особенностях ваших продуктов...', saving: 'Сохранение...', save: 'Сохранить контактный профиль' },
};

export default function FarmerProfilePage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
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

  useEffect(() => () => {
    if (imagePreview?.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
  }, [imagePreview]);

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
      toast.success(text.updated);
    } catch {
      toast.error(text.failed);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="max-w-xl mx-auto px-4 py-8"><div className="card h-64 animate-pulse" /></div>;

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-2">{text.title}</h1>
      <p className="text-sm text-gray-600 mb-6">{text.subtitle}</p>

      {profile?.is_verified === false && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800 mb-6">
          {text.pending}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Profile image */}
        <div className="card p-5">
          <h2 className="font-semibold mb-3">{text.image}</h2>
          <label className="cursor-pointer inline-block">
            {imagePreview ? (
              <div className="relative w-32 h-32">
                <Image
                  src={imagePreview}
                  alt={text.imageAlt}
                  fill
                  sizes="128px"
                  unoptimized={imagePreview.startsWith('blob:')}
                  className="object-cover rounded-xl border-2 border-gray-200"
                />
              </div>
            ) : (
              <div className="w-32 h-32 border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center text-gray-400 hover:border-primary-400">
                <Upload className="w-6 h-6 mb-1" />
                <span className="text-xs">{text.upload}</span>
              </div>
            )}
            <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
          </label>
        </div>

        {/* Farm details */}
        <div className="card p-5 space-y-4">
          <h2 className="font-semibold">{text.details}</h2>
          {[
            { key: 'farm_name', label: text.farmName, placeholder: text.farmPlaceholder },
            { key: 'phone', label: text.phone, placeholder: '+994 XX XXX XX XX' },
          ].map(({ key, label, placeholder }) => (
            <div key={key}>
              <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
              <input required={key === 'farm_name' || key === 'phone'} value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} className="input" placeholder={placeholder} />
            </div>
          ))}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {text.location}
            </label>
            <AzerbaijanLocationSelect
              locale={locale}
              value={form.farm_location}
              onChange={e => setForm(f => ({ ...f, farm_location: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{text.email}</label>
            <input value={user?.email || profile?.email || ''} readOnly className="input bg-gray-100 cursor-not-allowed" />
            <p className="text-xs text-gray-500 mt-1">{text.emailHelp}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{text.about}</label>
            <textarea value={form.farm_description} onChange={e => setForm(f => ({ ...f, farm_description: e.target.value }))} rows={3} className="input resize-none" placeholder={text.aboutPlaceholder} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{text.story}</label>
            <textarea value={form.farm_bio} onChange={e => setForm(f => ({ ...f, farm_bio: e.target.value }))} rows={4} className="input resize-none" placeholder={text.storyPlaceholder} />
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary w-full flex items-center justify-center gap-2">
          {saving ? <><Loader className="w-4 h-4 animate-spin" /> {text.saving}</> : text.save}
        </button>
      </form>
    </div>
  );
}
