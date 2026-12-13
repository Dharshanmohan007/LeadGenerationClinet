import DsaLayout from '../../components/dsa/layout/DsaLayout';
import EnquiryTableModule from '../../components/dsa/enquiries/EnquiryTableModule';
import { buildStandardEnquiryColumns } from '../../components/dsa/enquiries/standardEnquiryColumns';

export default function DsaWebsiteEnquiriesPage() {
  const columns = buildStandardEnquiryColumns();

  return (
    <DsaLayout
      pageTitle="Website Enquiries"
      pageSubtitle="Customer leads submitted through the MUKTIVA personal loan form"
    >
      <EnquiryTableModule
        source="website"
        title="Website Enquiries"
        description="Review, filter, update status, and record follow-up notes on enquiries submitted from the MUKTIVA website."
        emptyTitle="No Website Enquiries Yet"
        emptyDescription="New personal loan enquiries submitted at /apply will appear here automatically."
        columns={columns}
      />
    </DsaLayout>
  );
}
