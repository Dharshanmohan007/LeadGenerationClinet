import { useState } from 'react';
import { Plus } from 'lucide-react';
import Button from '../../components/common/Button';
import EnquiryTableModule from '../../components/dsa/enquiries/EnquiryTableModule';
import ManualEnquiryModal from '../../components/dsa/enquiries/ManualEnquiryModal';
import { buildStandardEnquiryColumns } from '../../components/dsa/enquiries/standardEnquiryColumns';
import DsaLayout from '../../components/dsa/layout/DsaLayout';

export default function DsaManualEnquiriesPage() {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [createdBanner, setCreatedBanner] = useState('');

  const columns = buildStandardEnquiryColumns();

  function handleCreated(enquiry) {
    setRefreshTrigger((prev) => prev + 1);
    if (enquiry?.referenceId) {
      setCreatedBanner(
        `Manual enquiry ${enquiry.referenceId} (${enquiry.name}) saved to MongoDB.`
      );
      setTimeout(() => setCreatedBanner(''), 4500);
    }
  }

  return (
    <DsaLayout
      pageTitle="Manual Enquiry"
      pageSubtitle="Add and manage personal loan enquiries entered manually by the DSA team"
    >
      <div className="space-y-4">
        {createdBanner && (
          <div
            role="status"
            className="rounded-xl border border-lf-green-border bg-lf-green-tint px-4 py-3 text-sm font-medium text-lf-green-dark"
          >
            {createdBanner}
          </div>
        )}

        <EnquiryTableModule
          source="manual"
          title="Manual Enquiry"
          description="Create manual customer enquiries using the standard 3-step loan enquiry form and manage all manual records."
          emptyTitle="No Manual Enquiries Yet"
          emptyDescription="Click Add Enquiry to create and store a manual customer enquiry."
          columns={columns}
          refreshTrigger={refreshTrigger}
          headerActions={
            <Button
              type="button"
              size="sm"
              onClick={() => setIsAddModalOpen(true)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Enquiry
            </Button>
          }
        />
      </div>

      {isAddModalOpen && (
        <ManualEnquiryModal
          onClose={() => setIsAddModalOpen(false)}
          onCreated={handleCreated}
        />
      )}
    </DsaLayout>
  );
}
