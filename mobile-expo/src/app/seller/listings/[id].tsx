import { useLocalSearchParams } from 'expo-router';
import { ListingForm } from '@/components/listing-form';

export default function EditListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ListingForm productId={id} />;
}
