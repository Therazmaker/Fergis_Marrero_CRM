import React from 'react';
import EnergeticRecordView from '@/components/EnergeticRecordView';

export default function FichaEnergeticaPodoPage({ params }: { params: { id: string } }) {
  return <EnergeticRecordView clientId={params.id} />;
}
