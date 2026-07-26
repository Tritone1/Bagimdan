'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useEffect, useState } from 'react';
import CustomerGroupsAdmin from '@/components/CustomerGroupsAdmin';

export default function AdminCustomerGroupsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !authLoading && (!user || user.role !== 'admin')) {
      router.push('/');
    }
  }, [mounted, authLoading, user, router]);

  if (!mounted || authLoading) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <CustomerGroupsAdmin />
    </div>
  );
}
