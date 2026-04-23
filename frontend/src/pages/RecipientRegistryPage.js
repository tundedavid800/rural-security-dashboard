import React from 'react';
import Sidebar from '../components/Layout/Sidebar';
import Header from '../components/Layout/Header';
import RecipientRegistry from '../components/Recipients/RecipientRegistry';

export default function RecipientRegistryPage() {
  return (
    <div className="flex h-screen overflow-hidden bg-dashboard-dark">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <div className="flex-1 p-4 overflow-hidden min-h-0">
          <RecipientRegistry />
        </div>
      </div>
    </div>
  );
}
